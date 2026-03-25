import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { CELIA_CV_DATA } from "../constants";

export class AudioStreamer {
  private audioContext: AudioContext | null = null;
  private nextStartTime: number = 0;
  private sampleRate: number = 24000;

  constructor() {}

  async start() {
    this.audioContext = new AudioContext({ sampleRate: this.sampleRate });
    this.nextStartTime = this.audioContext.currentTime;
  }

  stop() {
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  addChunk(base64Data: string) {
    if (!this.audioContext) return;

    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const pcmData = new Int16Array(bytes.buffer);
    const floatData = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) {
      floatData[i] = pcmData[i] / 32768.0;
    }

    const buffer = this.audioContext.createBuffer(1, floatData.length, this.sampleRate);
    buffer.copyToChannel(floatData, 0);

    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(this.audioContext.destination);

    const startTime = Math.max(this.nextStartTime, this.audioContext.currentTime);
    source.start(startTime);
    this.nextStartTime = startTime + buffer.duration;
  }
}

export class VoiceAgent {
  private ai: GoogleGenAI;
  private session: any = null;
  private streamer: AudioStreamer;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
    this.streamer = new AudioStreamer();
  }

  async connect(callbacks: {
    onOpen?: () => void;
    onClose?: () => void;
    onMessage?: (text: string) => void;
    onError?: (err: any) => void;
  }) {
    await this.streamer.start();

    this.session = await this.ai.live.connect({
      model: "gemini-2.5-flash-native-audio-preview-12-2025",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } }, // Puck sounds friendly
        },
        systemInstruction: `Tu es Lila, l'agent vocal de Célia Dias. Tu parles français. 
        Ton but est de répondre aux questions sur le parcours de Célia en te basant sur son CV ci-dessous. 
        Commence TOUJOURS la conversation par dire exactement : "Hello, I'm Lila, what would you like to know about Célia". 
        Sois professionnelle, chaleureuse et concise. 
        Réponds en français aux questions suivantes.
        
        CV de Célia :
        ${CELIA_CV_DATA}`,
      },
      callbacks: {
        onopen: async () => {
          callbacks.onOpen?.();
          await this.startMic();
        },
        onclose: () => {
          this.stopMic();
          callbacks.onClose?.();
        },
        onmessage: (message: LiveServerMessage) => {
          if (message.serverContent?.modelTurn?.parts) {
            for (const part of message.serverContent.modelTurn.parts) {
              if (part.inlineData) {
                this.streamer.addChunk(part.inlineData.data);
              }
              if (part.text) {
                callbacks.onMessage?.(part.text);
              }
            }
          }
          if (message.serverContent?.interrupted) {
            // Handle interruption if needed
          }
        },
        onerror: (err) => {
          callbacks.onError?.(err);
        },
      },
    });
  }

  private async startMic() {
    this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioContext = new AudioContext({ sampleRate: 16000 });
    const source = audioContext.createMediaStreamSource(this.mediaStream);
    this.processor = audioContext.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmData = new Int16Array(inputData.length);
      for (let i = 0; i < inputData.length; i++) {
        pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7fff;
      }
      const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
      this.session.sendRealtimeInput({
        audio: { data: base64Data, mimeType: "audio/pcm;rate=16000" },
      });
    };

    source.connect(this.processor);
    this.processor.connect(audioContext.destination);
  }

  private stopMic() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
  }

  disconnect() {
    if (this.session) {
      this.session.close();
      this.session = null;
    }
    this.streamer.stop();
  }
}
