import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface Props {
  onClose: () => void;
}

export default function AboutLegalSystem({ onClose }: Props) {
  const sections = [
    {
      title: "1. About the App",
      content: (
        <div className="space-y-4 text-sm text-white/70 font-light leading-relaxed">
          <p>Orion is a state-of-the-art AI-powered voice assistant engineered to provide an unparalleled, frictionless conversational interface. It merges sub-second voice interactions with real-time semantic displays, creating a highly premium and immersive user experience.</p>
          <p>Core system specifications:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Ultra-low latency biometric voice synchronization</li>
            <li>Immersive, fluid visual feedback systems</li>
            <li>Advanced contextual intelligence and memory retention</li>
          </ul>
          <p>Orion was designed from the ground up for power users who demand precision, speed, and absolute clarity from their digital systems.</p>
        </div>
      )
    },
    {
      title: "2. System Architecture",
      content: (
        <div className="space-y-4 text-sm text-white/70 font-light leading-relaxed">
          <p>This system was designed, directed, and engineered by Vishal, acting as the primary owner and lead developer.</p>
          <p>The architecture emphasizes raw execution speed, security, and a relentless focus on interface quality. Through proprietary visual rendering techniques and dynamic audio processing, the application sets a new benchmark for web-based voice intelligence.</p>
        </div>
      )
    },
    {
      title: "3. Privacy Architecture",
      content: (
        <div className="space-y-4 text-sm text-white/70 font-light leading-relaxed">
          <p><strong className="text-white/90 font-medium">3.1 Minimal Data Footprint:</strong> Orion operates on a principle of rigid data minimalism. It only processes telemetry required for immediate functionality.</p>
          <p><strong className="text-white/90 font-medium">3.2 Audio Processing:</strong> Microphone streams are strictly used for live semantic analysis and interactions. The system does not silently capture audio.</p>
          <p><strong className="text-white/90 font-medium">3.3 Cloud Processing:</strong> Enterprise-grade security protocols encrypt all traffic during AI processing.</p>
          <p><strong className="text-white/90 font-medium">3.4 Transparency:</strong> No intrusive advertising. No unauthorized telemetry or data sales.</p>
        </div>
      )
    },
    {
      title: "4. Licensing & Open Source Integration",
      content: (
        <div className="space-y-4 text-sm text-white/70 font-light leading-relaxed">
          <p>Orion utilizes industry-standard cryptographic and rendering libraries. All third-party software, including open-source libraries and external APIs, strictly adhere to their respective corporate licenses (MIT, Apache 2.0). Proprietary assets remain the exclusive intellectual property of the developer.</p>
        </div>
      )
    },
    {
      title: "5. Contact & Support Operations",
      content: (
        <div className="space-y-2 text-sm text-white/70 font-light leading-relaxed">
          <p>Developer: Vishal</p>
          <p>Location: India</p>
          <p>Direct Inquiries: <a href="mailto:vishal.builds09@gmail.com" className="text-blue-400 hover:text-blue-300 transition-colors">vishal.builds09@gmail.com</a></p>
        </div>
      )
    },
    {
      title: "6. Legal Disclaimers",
      content: (
        <ul className="list-disc pl-5 space-y-2 text-sm text-white/70 font-light leading-relaxed">
          <li>System intelligence is algorithmically generated and supplied "as-is".</li>
          <li>We assume no liability for the downstream utilization of system outputs.</li>
          <li>The visual marks, source code, and design systems are copyrighted.</li>
          <li>System terms and conditions may adapt to operational compliance scaling.</li>
        </ul>
      )
    },
    {
      title: "7. Copyright Protection",
      content: (
        <div className="space-y-2 text-sm text-white/70 font-light leading-relaxed">
          <p>© 2026 Vishal. All rights reserved.</p>
        </div>
      )
    }
  ];

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-black/80 backdrop-blur-2xl animate-in fade-in slide-in-from-left-8 duration-500">
       {/* Header */}
       <div className="flex items-center gap-4 p-6 md:p-8 border-b border-white/10 bg-black/50 sticky top-0 z-10">
         <button onClick={onClose} className="p-3 rounded-full hover:bg-white/10 transition-colors group">
           <ChevronLeft className="w-6 h-6 text-white/60 group-hover:text-white transition-colors" />
         </button>
         <div>
           <h1 className="text-2xl font-extralight tracking-[0.2em] footer-shine-text">ORION</h1>
           <p className="text-[10px] font-mono tracking-widest footer-shine-text uppercase">Intelligent Voice Assistant</p>
         </div>
       </div>

       {/* Content */}
       <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-8">
         <div className="max-w-3xl mx-auto space-y-6 pb-20">
           {sections.map((section, idx) => (
             <div key={idx} className="border border-white/10 rounded-2xl bg-white/5 p-6">
               <h2 className="text-sm font-medium tracking-wider text-white/90 uppercase mb-4 pb-4 border-b border-white/5">{section.title}</h2>
               <div>
                 {section.content}
               </div>
             </div>
           ))}
         </div>
       </div>
    </div>
  );
}
