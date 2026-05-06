import { useState, useEffect, useRef, useCallback } from "react";

const DISEASES = [
  {
    name: "アレルギー",
    en: "Allergy",
    icon: "🌿",
    base: [19, 61, 96, 124, 667, 726, 741, 786, 791, 879],
    specific: [667, 726, 741, 788, 791],
    color: "#4ade80",
  },
  {
    name: "喘息",
    en: "Asthma",
    icon: "💨",
    base: [19, 61, 96, 124, 667, 726, 741, 786, 791, 879],
    specific: [667, 728, 741, 788, 789, 881],
    color: "#60a5fa",
  },
  {
    name: "関節炎",
    en: "Arthritis",
    icon: "🦴",
    base: [19, 61, 96, 124, 667, 726, 741, 786, 791, 879],
    specific: [667, 728, 741, 786, 879],
    color: "#f59e0b",
  },
  {
    name: "低血圧",
    en: "Hypotension",
    icon: "❤️",
    base: [19, 61, 96, 124, 667, 726, 741, 786, 791, 879],
    specific: [61, 96, 124, 667, 726, 741],
    color: "#f87171",
  },
  {
    name: "腫瘍",
    en: "Tumor",
    icon: "🔬",
    base: [19, 61, 96, 124, 667, 726, 741, 786, 791, 879],
    specific: [19, 21, 59, 71, 94, 667, 728],
    color: "#c084fc",
  },
];

const DURATION = 180;

export default function FrequencyHealer() {
  const [selected, setSelected] = useState(null);
  const [phase, setPhase] = useState("select");
  const [freqIndex, setFreqIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentHz, setCurrentHz] = useState(0);

  const audioCtxRef = useRef(null);
  const oscillatorRef = useRef(null);
  const gainRef = useRef(null);
  const timerRef = useRef(null);
  const stateRef = useRef({ phase: "select", freqIndex: 0 });

  const disease = DISEASES.find((d) => d.name === selected);

  const getFrequencies = (ph) => {
    if (!disease) return [];
    return ph === "base" ? disease.base : disease.specific;
  };

  const playFrequency = useCallback((hz) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    if (oscillatorRef.current) {
      try {
        gainRef.current.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
        oscillatorRef.current.stop(ctx.currentTime + 0.25);
      } catch {}
    }
    const audibleHz = hz < 20 ? 20 : hz > 20000 ? 1000 : hz;
    setTimeout(() => {
      if (!audioCtxRef.current) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = audibleHz;
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      oscillatorRef.current = osc;
      gainRef.current = gain;
      setCurrentHz(hz);
    }, 280);
  }, []);

  const stopAll = useCallback(() => {
    clearInterval(timerRef.current);
    if (oscillatorRef.current && audioCtxRef.current) {
      try {
        gainRef.current.gain.linearRampToValueAtTime(0, audioCtxRef.current.currentTime + 0.3);
        oscillatorRef.current.stop(audioCtxRef.current.currentTime + 0.35);
      } catch {}
      oscillatorRef.current = null;
    }
    setIsPlaying(false);
    setCurrentHz(0);
  }, []);

  const startSession = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
    const freqs = disease?.base || [];
    stateRef.current = { phase: "base", freqIndex: 0 };
    setPhase("base");
    setFreqIndex(0);
    setTimeLeft(DURATION);
    setIsPlaying(true);
    playFrequency(freqs[0]);
  };

  const handleStop = () => {
    stopAll();
    setPhase("select");
    setSelected(null);
    setFreqIndex(0);
  };

  useEffect(() => {
    if (!isPlaying) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          const currentPhase = stateRef.current.phase;
          const currentIndex = stateRef.current.freqIndex;
          const freqs = currentPhase === "base" ? disease?.base || [] : disease?.specific || [];
          const nextIndex = currentIndex + 1;
          if (nextIndex < freqs.length) {
            stateRef.current.freqIndex = nextIndex;
            setFreqIndex(nextIndex);
            playFrequency(freqs[nextIndex]);
            return DURATION;
          } else if (currentPhase === "base") {
            stateRef.current.phase = "specific";
            stateRef.current.freqIndex = 0;
            setPhase("specific");
            setFreqIndex(0);
            const sp = disease?.specific || [];
            if (sp.length > 0) playFrequency(sp[0]);
            return DURATION;
          } else {
            clearInterval(timerRef.current);
            stopAll();
            setPhase("done");
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isPlaying, disease, playFrequency, stopAll]);

  const frequencies = getFrequencies(phase);
  const progress = ((DURATION - timeLeft) / DURATION) * 100;
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  return (
    <div style={{
      minHeight: "100vh",
      background: "radial-gradient(ellipse at 20% 50%, #0a0a1a, #000008)",
      fontFamily: "Georgia, serif",
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", padding: "20px", color: "#e8e0f0",
    }}>
      <div style={{ textAlign: "center", marginBottom: "36px" }}>
        <div style={{ fontSize: "11px", letterSpacing: "6px", color: "#7c6fa0", marginBottom: "8px" }}>
          US PATENT 6424864 × PEGASOS
        </div>
        <h1 style={{
          fontSize: "26px", fontWeight: "300", letterSpacing: "2px", margin: 0,
          background: "linear-gradient(135deg, #d4b8ff, #8b5cf6, #60a5fa)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>Wave Frequency Healer</h1>
        <div style={{ fontSize: "12px", color: "#6b5c8a", marginTop: "4px" }}>疾患別・特許周波数セラピー</div>
      </div>

      {phase === "select" && (
        <div style={{ width: "100%", maxWidth: "360px" }}>
          <p style={{ textAlign: "center", fontSize: "13px", color: "#9d8abf", marginBottom: "20px" }}>症状を選んでください</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {DISEASES.map((d) => (
              <button key={d.name} onClick={() => setSelected(d.name)} style={{
                background: selected === d.name ? `linear-gradient(135deg, ${d.color}22, ${d.color}44)` : "rgba(255,255,255,0.03)",
                border: selected === d.name ? `1px solid ${d.color}88` : "1px solid rgba(255,255,255,0.08)",
                borderRadius: "12px", padding: "14px 18px", cursor: "pointer",
                display: "flex", alignItems: "center", gap: "12px", color: "#e8e0f0",
              }}>
                <span style={{ fontSize: "22px" }}>{d.icon}</span>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: "14px", fontWeight: "500" }}>{d.name}</div>
                  <div style={{ fontSize: "11px", color: "#7c6fa0", marginTop: "2px" }}>{d.specific.join(" · ")} Hz</div>
                </div>
                {selected === d.name && <div style={{ marginLeft: "auto", color: d.color }}>✓</div>}
              </button>
            ))}
          </div>
          {selected && (
            <button onClick={startSession} style={{
              width: "100%", marginTop: "20px", padding: "15px",
              background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
              border: "none", borderRadius: "12px", color: "white",
              fontSize: "15px", fontWeight: "500", cursor: "pointer",
            }}>🎵 セラピー開始</button>
          )}
        </div>
      )}

      {(phase === "base" || phase === "specific") && disease && (
        <div style={{ width: "100%", maxWidth: "360px", textAlign: "center" }}>
          <div style={{ fontSize: "11px", letterSpacing: "4px", color: "#7c6fa0", marginBottom: "6px" }}>
            {phase === "base" ? "基本セラピー" : `${disease.name}専用周波数`}
          </div>
          <div style={{ position: "relative", margin: "0 auto 28px", width: "180px", height: "180px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {[1,2,3].map((i) => (
              <div key={i} style={{
                position: "absolute",
                width: `${140+i*28}px`, height: `${140+i*28}px`,
                borderRadius: "50%",
                border: `1px solid ${disease.color}${i===1?"55":i===2?"33":"18"}`,
                animation: `ripple ${1.2+i*0.4}s ease-in-out infinite`,
              }} />
            ))}
            <div style={{
              width: "140px", height: "140px", borderRadius: "50%",
              background: `radial-gradient(circle, ${disease.color}44 0%, transparent 70%)`,
              border: `2px solid ${disease.color}77`,
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            }}>
              <div style={{ fontSize: "32px", fontWeight: "300", color: disease.color }}>{currentHz.toLocaleString()}</div>
              <div style={{ fontSize: "11px", color: "#7c6fa0", marginTop: "2px" }}>Hz</div>
            </div>
          </div>
          <div style={{ marginBottom: "20px" }}>
            <div style={{ height: "3px", background: "rgba(255,255,255,0.08)", borderRadius: "2px", overflow: "hidden", marginBottom: "6px" }}>
              <div style={{ height: "100%", width: `${progress}%`, background: `linear-gradient(90deg, ${disease.color}66, ${disease.color})`, transition: "width 1s linear" }} />
            </div>
            <div style={{ fontSize: "13px", color: "#7c6fa0" }}>{mins}:{secs.toString().padStart(2,"0")}</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", justifyContent: "center", marginBottom: "24px" }}>
            {frequencies.map((f, i) => (
              <div key={i} style={{
                padding: "3px 9px", borderRadius: "20px", fontSize: "10px",
                background: i===freqIndex ? `${disease.color}33` : "rgba(255,255,255,0.04)",
                border: `1px solid ${i===freqIndex ? disease.color+"88" : "rgba(255,255,255,0.07)"}`,
                color: i===freqIndex ? disease.color : "#6b5c8a",
                fontWeight: i===freqIndex ? "600" : "400",
              }}>{f.toLocaleString()}</div>
            ))}
          </div>
          <button onClick={handleStop} style={{
            padding: "11px 28px", background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px", color: "#9d8abf", fontSize: "13px", cursor: "pointer",
          }}>停止</button>
        </div>
      )}

      {phase === "done" && (
        <div style={{ textAlign: "center", maxWidth: "300px" }}>
          <div style={{ fontSize: "44px", marginBottom: "14px" }}>✨</div>
          <h2 style={{ fontSize: "18px", fontWeight: "300", marginBottom: "8px" }}>セラピー完了</h2>
          <p style={{ fontSize: "12px", color: "#7c6fa0", lineHeight: "1.8", marginBottom: "24px" }}>
            {disease?.name}の周波数セラピーが完了しました。<br />ゆっくり深呼吸してください。
          </p>
          <button onClick={() => { setPhase("select"); setSelected(null); setFreqIndex(0); }} style={{
            padding: "13px 28px", background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
            border: "none", borderRadius: "10px", color: "white", fontSize: "14px", cursor: "pointer",
          }}>もう一度</button>
        </div>
      )}

      <style>{`@keyframes ripple { 0%,100%{transform:scale(0.97);opacity:0.7} 50%{transform:scale(1.03);opacity:0.3} }`}</style>
    </div>
  );
}
