import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, User, Mail, Phone, MapPin, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VoiceAgent } from './services/voiceAgent';

export default function App() {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'active' | 'error'>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const agentRef = useRef<VoiceAgent | null>(null);

  const toggleAgent = async () => {
    if (isActive) {
      agentRef.current?.disconnect();
      setIsActive(false);
      setStatus('idle');
    } else {
      setStatus('connecting');
      try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error('Gemini API Key is missing');
        
        agentRef.current = new VoiceAgent(apiKey);
        await agentRef.current.connect({
          onOpen: () => {
            setIsActive(true);
            setStatus('active');
          },
          onClose: () => {
            setIsActive(false);
            setStatus('idle');
          },
          onMessage: (text) => {
            setTranscript(prev => (prev + ' ' + text).slice(-200));
          },
          onError: (err) => {
            console.error('Agent error:', err);
            setStatus('error');
          }
        });
      } catch (err) {
        console.error('Failed to connect:', err);
        setStatus('error');
      }
    }
  };

  useEffect(() => {
    return () => {
      agentRef.current?.disconnect();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0502] text-[#e0d8d0] font-sans selection:bg-[#ff4e00] selection:text-white overflow-hidden relative">
      {/* Immersive Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-[#3a1510] rounded-full blur-[120px] opacity-30" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-[#ff4e00] rounded-full blur-[120px] opacity-10" />
      </div>

      <main className="relative z-10 max-w-4xl mx-auto px-6 py-12 md:py-24 flex flex-col items-center justify-center min-h-screen">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <h1 className="text-6xl md:text-8xl font-serif font-light tracking-tight mb-4 text-white">
            Célia Dias
          </h1>
          <p className="text-xl md:text-2xl font-light text-[#ff4e00] tracking-widest uppercase">
            Chargée de Communication
          </p>
        </motion.div>

        {/* Voice Interaction Area */}
        <div className="relative w-full max-w-md aspect-square flex items-center justify-center mb-12">
          <AnimatePresence>
            {isActive && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <div className="w-full h-full rounded-full border border-[#ff4e00]/20 animate-pulse" />
                <div className="absolute w-[80%] h-[80%] rounded-full border border-[#ff4e00]/40 animate-ping" />
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleAgent}
            className={`relative z-20 w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all duration-500 shadow-2xl ${
              isActive 
                ? 'bg-[#ff4e00] text-white' 
                : 'bg-white/5 backdrop-blur-xl border border-white/10 text-white hover:bg-white/10'
            }`}
          >
            {isActive ? <Mic size={48} /> : <MicOff size={48} />}
            <span className="mt-4 text-sm font-medium tracking-widest uppercase">
              {status === 'connecting' ? 'Connecting...' : isActive ? 'Lila is active' : 'Talk to Lila'}
            </span>
          </motion.button>
        </div>

        {/* Transcript / Status */}
        <div className="w-full max-w-2xl text-center h-24 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {status === 'active' ? (
              <motion.div
                key="active"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-lg md:text-xl italic font-serif text-white/60"
              >
                {transcript || "Posez vos questions sur le parcours de Célia..."}
              </motion.div>
            ) : status === 'error' ? (
              <motion.div
                key="error"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-red-500"
              >
                Une erreur est survenue. Veuillez réessayer.
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-white/40 max-w-md"
              >
                Cliquez sur le bouton pour démarrer une conversation vocale avec Lila, l'assistante de Célia.
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Quick Info Grid */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 1 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full mt-12 pt-12 border-t border-white/10"
        >
          <div className="flex items-center space-x-4 group">
            <div className="p-3 rounded-full bg-white/5 group-hover:bg-[#ff4e00]/20 transition-colors">
              <MapPin size={20} className="text-[#ff4e00]" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-white/40">Localisation</p>
              <p className="text-sm">Montgeron, 91230</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 group">
            <div className="p-3 rounded-full bg-white/5 group-hover:bg-[#ff4e00]/20 transition-colors">
              <Mail size={20} className="text-[#ff4e00]" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-white/40">Email</p>
              <p className="text-sm">Celiadias2611@gmail.com</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 group">
            <div className="p-3 rounded-full bg-white/5 group-hover:bg-[#ff4e00]/20 transition-colors">
              <Phone size={20} className="text-[#ff4e00]" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-white/40">Téléphone</p>
              <p className="text-sm">07 68 38 36 16</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 group">
            <div className="p-3 rounded-full bg-white/5 group-hover:bg-[#ff4e00]/20 transition-colors">
              <User size={20} className="text-[#ff4e00]" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-white/40">Formation Actuelle</p>
              <p className="text-sm">Master Creative Strategies @ Sup de Pub</p>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-8 left-0 right-0 z-10 text-center text-[10px] uppercase tracking-[0.2em] text-white/20">
        Powered by Gemini Live API & Lila Voice Agent
      </footer>
    </div>
  );
}
