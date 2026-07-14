"use client";

import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "rochelle-devotional-reflection-v1";
const ASSET_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const reflectionParagraphs = [
  "Some mornings begin with responsibilities already waiting for you.",
  "There may be patients to care for, decisions to make, unfamiliar situations to face, and people who need your attention even when you feel tired yourself.",
  "Jesus does not ignore the weight you carry. He does not tell you to pretend that you are not weary. Instead, He invites you to come closer.",
  "The rest Jesus offers does not always mean the day will become easy. It means you do not have to face the day disconnected from Him.",
  "You can bring Him your tiredness, your uncertainty, your fear of making mistakes, and the pressure you feel to have everything under control.",
  "Before you enter the hospital, pause and remember that you are not walking in alone. Jesus goes with you. His presence can steady your heart, guide your decisions, and give you strength one moment at a time.",
  "You do not need enough strength for the entire day right now. Receive the grace you need for the next step.",
  "You are caring for others, but Jesus is also caring for you.",
];

const prayerParagraphs = [
  "Jesus,",
  "Thank You for inviting me to come to You just as I am.",
  "You see every responsibility before me today, every concern on my mind, and every place where I already feel tired.",
  "Please help me release the weight I was never meant to carry alone.",
  "Go with me as I enter the hospital. Give me wisdom when I am uncertain, patience when the day becomes difficult, and compassion for every person placed in my care.",
  "When I feel overwhelmed, quiet my heart. When I feel weak, remind me that Your strength is available to me. When I cannot control the outcome, help me trust You.",
  "Let Your peace guide me, Your love flow through me, and Your presence remain close throughout my shift.",
  "Thank You for being my refuge, my strength, and my rest.",
  "In Your name,\nAmen.",
];

const affirmation =
  "I do not have to carry today alone. Jesus is with me, His grace is sufficient, and I can take this day one step at a time.";

function writeStoredReflection(text: string) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, remember: true, text }),
    );
  } catch {
    // The reflection still remains in page memory when storage is unavailable.
  }
}

export default function Home() {
  const [reflection, setReflection] = useState("");
  const [remember, setRemember] = useState(false);
  const [reminderVisible, setReminderVisible] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [prayerVisible, setPrayerVisible] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [swanFlying, setSwanFlying] = useState(false);
  const [loveMessageVisible, setLoveMessageVisible] = useState(false);
  const prayerRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const musicOscillatorsRef = useRef<OscillatorNode[]>([]);
  const musicIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioSuspendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const melodyIndexRef = useRef(0);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (!stored) return;

      const parsed: unknown = JSON.parse(stored);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "version" in parsed &&
        "remember" in parsed &&
        "text" in parsed &&
        parsed.version === 1 &&
        parsed.remember === true &&
        typeof parsed.text === "string"
      ) {
        setReflection(parsed.text);
        setRemember(true);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage restrictions and keep the experience in page memory.
      }
    }
  }, []);

  useEffect(() => {
    const section = prayerRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      setPrayerVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPrayerVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (swanTimerRef.current) clearTimeout(swanTimerRef.current);
      if (musicIntervalRef.current) clearInterval(musicIntervalRef.current);
      if (audioSuspendTimerRef.current) clearTimeout(audioSuspendTimerRef.current);
      musicOscillatorsRef.current.forEach((oscillator) => oscillator.stop());
      void audioContextRef.current?.close();
    },
    [],
  );

  const handleReflectionChange = (value: string) => {
    setReflection(value);
    if (remember) writeStoredReflection(value);
  };

  const handleRememberChange = (checked: boolean) => {
    setRemember(checked);
    if (checked) {
      writeStoredReflection(reflection);
      return;
    }

    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing is transmitted if local storage is unavailable.
    }
  };

  const copyAffirmation = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(affirmation);
      } else {
        const fallback = document.createElement("textarea");
        fallback.value = affirmation;
        fallback.setAttribute("readonly", "");
        fallback.style.position = "fixed";
        fallback.style.opacity = "0";
        document.body.appendChild(fallback);
        fallback.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(fallback);
        if (!copied) throw new Error("Copy was unavailable");
      }
      setCopyStatus("Copied to your clipboard.");
    } catch {
      setCopyStatus("Copying is unavailable here. You can select the reminder instead.");
    }

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopyStatus(""), 3200);
  };

  const playBellNote = (context: AudioContext, output: AudioNode) => {
    const notes = [523.25, 659.25, 783.99, 659.25];
    const oscillator = context.createOscillator();
    const noteGain = context.createGain();
    const now = context.currentTime;

    oscillator.type = "sine";
    oscillator.frequency.value = notes[melodyIndexRef.current % notes.length];
    melodyIndexRef.current += 1;
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(0.026, now + 0.08);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    oscillator.connect(noteGain).connect(output);
    oscillator.start(now);
    oscillator.stop(now + 2.9);
  };

  const startMusic = async () => {
    if (audioSuspendTimerRef.current) {
      clearTimeout(audioSuspendTimerRef.current);
      audioSuspendTimerRef.current = null;
    }

    const AudioContextClass =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioContextClass) return;

    let context = audioContextRef.current;
    let master = musicGainRef.current;

    if (!context || !master) {
      context = new AudioContextClass();
      master = context.createGain();
      const filter = context.createBiquadFilter();
      const now = context.currentTime;

      filter.type = "lowpass";
      filter.frequency.value = 1150;
      filter.Q.value = 0.4;
      master.gain.setValueAtTime(0.0001, now);
      master.connect(filter).connect(context.destination);

      [174.61, 220, 261.63, 329.63].forEach((frequency, index) => {
        const oscillator = context!.createOscillator();
        const voiceGain = context!.createGain();
        oscillator.type = index % 2 === 0 ? "sine" : "triangle";
        oscillator.frequency.value = frequency;
        oscillator.detune.value = index % 2 === 0 ? -3 : 3;
        voiceGain.gain.value = index === 0 ? 0.045 : 0.025;
        oscillator.connect(voiceGain).connect(master!);
        oscillator.start();
        musicOscillatorsRef.current.push(oscillator);
      });

      audioContextRef.current = context;
      musicGainRef.current = master;
    }

    await context.resume();
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.exponentialRampToValueAtTime(0.48, now + 1.4);
    playBellNote(context, master);

    if (musicIntervalRef.current) clearInterval(musicIntervalRef.current);
    musicIntervalRef.current = setInterval(() => {
      if (audioContextRef.current && musicGainRef.current) {
        playBellNote(audioContextRef.current, musicGainRef.current);
      }
    }, 5200);

    setMusicPlaying(true);
  };

  const stopMusic = () => {
    const context = audioContextRef.current;
    const master = musicGainRef.current;
    if (musicIntervalRef.current) {
      clearInterval(musicIntervalRef.current);
      musicIntervalRef.current = null;
    }

    if (context && master) {
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
      audioSuspendTimerRef.current = setTimeout(() => {
        void context.suspend();
        audioSuspendTimerRef.current = null;
      }, 760);
    }

    setMusicPlaying(false);
  };

  const toggleMusic = () => {
    if (musicPlaying) {
      stopMusic();
    } else {
      void startMusic();
    }
  };

  const releaseSwan = () => {
    if (swanFlying) return;
    setSwanFlying(true);
    swanTimerRef.current = setTimeout(() => setLoveMessageVisible(true), 720);
  };

  return (
    <main className="devotional-page">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <section className="hero" aria-labelledby="page-title">
        <div
          className="hero-image"
          aria-hidden="true"
          style={{ backgroundImage: `url("${ASSET_BASE_PATH}/hero-dawn.png")` }}
        />
        <div className="hero-scrim" aria-hidden="true" />

        <div className="hero-inner">
          <header className="topbar">
            <a className="brand" href="#page-title" aria-label="Morning Grace, return to the beginning">
              <span className="brand-mark" aria-hidden="true">✦</span>
              <span>Morning Grace</span>
            </a>
            <div className="topbar-actions">
              <button
                className={`music-toggle ${musicPlaying ? "is-playing" : ""}`}
                type="button"
                aria-pressed={musicPlaying}
                onClick={toggleMusic}
              >
                <span className="music-bars" aria-hidden="true"><i /><i /><i /></span>
                {musicPlaying ? "Pause music" : "Play soft music"}
              </button>
              <span className="for-rochelle">For Rochelle · Before your shift</span>
            </div>
          </header>

          <div className="hero-copy">
            <p className="eyebrow">A Morning Devotional for Rochelle</p>
            <h1 id="page-title">
              Grace for the
              <span className="script-line">Weight You Carry</span>
            </h1>
            <p className="hero-intro">
              A quiet place to breathe, release what feels heavy, and receive grace for the next step.
            </p>
            <a className="begin-link" href="#scripture">
              Begin this morning
              <span aria-hidden="true">↓</span>
            </a>
          </div>

          <p className="hero-whisper">You are not walking in alone.</p>
        </div>
      </section>

      <section className="content-section scripture-section" id="scripture" aria-labelledby="scripture-title">
        <div className="section-heading centered-heading">
          <p className="eyebrow">Today’s invitation</p>
          <h2 id="scripture-title">Come to Me, and rest.</h2>
        </div>

        <blockquote className="scripture-card primary-scripture">
          <span className="quote-mark" aria-hidden="true">“</span>
          <div>
            <p>Come to me, all you who are weary and burdened, and I will give you rest.</p>
            <p>Take my yoke upon you and learn from me, for I am gentle and humble in heart, and you will find rest for your souls.</p>
            <p>For my yoke is easy and my burden is light.</p>
          </div>
          <cite>Matthew 11:28–30</cite>
        </blockquote>

        <blockquote className="supporting-scripture">
          <div className="support-icon" aria-hidden="true">✦</div>
          <div>
            <p>“God is our refuge and strength,<br />an ever-present help in trouble.”</p>
            <cite>Psalm 46:1</cite>
          </div>
        </blockquote>
      </section>

      <section className="content-section reflection-section" aria-labelledby="reflection-title">
        <div className="reflection-grid">
          <div className="section-heading reflection-heading">
            <p className="eyebrow">A moment to breathe</p>
            <h2 id="reflection-title">The grace you need for the next step</h2>
            <div className="thread-line" aria-hidden="true"><span /></div>
          </div>

          <div className="reflection-copy">
            {reflectionParagraphs.map((paragraph, index) => (
              <p className={index === reflectionParagraphs.length - 1 ? "closing-reflection" : ""} key={paragraph}>
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="content-section encouragement-section" aria-label="A personal encouragement for Rochelle">
        <div className="encouragement-card">
          <span className="card-glow" aria-hidden="true" />
          <p className="eyebrow">For your heart today</p>
          <blockquote>
            “Rochelle, you are allowed to be tired without believing that you are failing. You do not have to carry every responsibility in your own strength. Bring the weight to Jesus, take the next step with Him, and trust that His grace will meet you throughout the day.”
          </blockquote>
          <span className="encouragement-signoff">Held by grace · One step at a time</span>
        </div>
      </section>

      <section className="content-section interaction-section" aria-labelledby="question-title">
        <div className="interaction-grid">
          <div className="question-copy">
            <p className="eyebrow">Pause &amp; release</p>
            <h2 id="question-title">What burden can you give to Jesus before you begin today?</h2>
            <p>You do not have to solve it here. Simply name it, breathe, and place it in His hands.</p>
          </div>

          <div className="reflection-input-card">
            <label htmlFor="private-reflection">My reflection</label>
            <textarea
              id="private-reflection"
              value={reflection}
              onChange={(event) => handleReflectionChange(event.target.value)}
              placeholder="Write what is on your heart…"
              rows={6}
            />
            <div className="privacy-row">
              <label className="remember-label">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => handleRememberChange(event.target.checked)}
                />
                <span className="custom-checkbox" aria-hidden="true" />
                Remember this on this device
              </label>
              <span className="privacy-note"><span aria-hidden="true">⌂</span> Your reflection stays on this device.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="content-section reminder-section" aria-labelledby="reminder-title">
        <div className="reminder-shell">
          <p className="eyebrow">Carry this with you</p>
          <h2 id="reminder-title">A reminder for today</h2>
          <button
            className="reminder-trigger"
            type="button"
            aria-expanded={reminderVisible}
            aria-controls="affirmation"
            onClick={() => setReminderVisible(true)}
          >
            Give me today’s reminder
            <span aria-hidden="true">✦</span>
          </button>

          <div className={`affirmation-wrap ${reminderVisible ? "is-visible" : ""}`} id="affirmation" aria-hidden={!reminderVisible}>
            <button className="affirmation-card" type="button" onClick={copyAffirmation} tabIndex={reminderVisible ? 0 : -1}>
              <span className="small-quote" aria-hidden="true">“</span>
              <span>{affirmation}</span>
              <span className="copy-hint"><span aria-hidden="true">□</span> Tap to copy</span>
            </button>
          </div>
          <p className="copy-status" role="status" aria-live="polite">{copyStatus}</p>
        </div>
      </section>

      <section
        className={`prayer-section ${prayerVisible ? "is-visible" : ""}`}
        ref={prayerRef}
        aria-labelledby="prayer-title"
      >
        <div className="prayer-halo" aria-hidden="true" />
        <div className="prayer-inner">
          <div className="section-heading centered-heading prayer-heading">
            <p className="eyebrow">Before you go</p>
            <h2 id="prayer-title">A prayer for your shift</h2>
            <span className="prayer-star" aria-hidden="true">✦</span>
          </div>

          <div className="prayer-copy">
            {prayerParagraphs.map((paragraph, index) => (
              <p key={paragraph} style={{ "--reveal-delay": `${index * 65}ms` } as React.CSSProperties}>
                {paragraph}
              </p>
            ))}
          </div>

          <p className="closing-blessing">Go gently. Grace will meet you there.</p>
        </div>
      </section>

      <footer>
        <span className="footer-mark" aria-hidden="true">✦</span>
        <p>Morning Grace for Rochelle</p>
        <p className="footer-note">Made as a quiet place to return to before the day begins.</p>
        <div className="swan-secret">
          <button
            className={`swan-button ${swanFlying ? "is-flying" : ""}`}
            type="button"
            aria-label="Open a hidden message for Rochelle"
            onClick={releaseSwan}
            disabled={swanFlying}
          >
            <span aria-hidden="true">🦢</span>
          </button>
          <p
            className={`love-message ${loveMessageVisible ? "is-visible" : ""}`}
            role="status"
            aria-live="polite"
          >
            I love you, Rochelle. <span>From Raheed.</span>
          </p>
        </div>
      </footer>
    </main>
  );
}
