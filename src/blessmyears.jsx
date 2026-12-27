import React, { useState, useEffect, useRef} from "react";
import * as tone from "tone";

const NOTES = [
    {
        key: 'a',
        note: 'C3',
        label: 'C3',
    },
    {
        key: 's',
        note: 'D3',
        label: 'D3',
    },
    {
        key: 'd',
        note: 'E3',
        label: 'E3',
    },
    {
        key: 'f',
        note: 'F3',
        label: 'F3',
    },
    {
        key: 'g',
        note: 'G3',
        label: 'G3',
    },
    {
        key: 'h',
        note: 'A3',
        label: 'A3',
    },
    {
        key: 'j',
        note: 'B3',
        label: 'B3',
    },
    {
        key: 'k',
        note: 'C4',
        label: 'C4',
    }
]

const TRACKS =[
    "Kick",
    "Snare",
    "Hat",
    "Bass",
]

export default function Blessmyears({ onAnalyserReady }) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [bpm, setBpm] = useState(124);
    const [currentStep, setCurrentStep] = useState(-1);
    const [activeNote, setActiveNote] = useState(null);
    const [grid, setGrid] = useState(() => [
        Array(16).fill(0),
        Array(16).fill(0),
        Array(16).fill(0),
        Array(16).fill(0),
    ]);

    const gridRef = useRef(grid);
    gridRef.current = grid;

    const synthsRef = useRef(null);
    const recorderRef = useRef(null);
    const seqRef = useRef(null);

    useEffect(() => {
        const analyser = tone.getContext().createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.85;

        const recorder = new tone.Recorder();
        tone.getDestination().connect(analyser);
        tone.getDestination().connect(recorder);

        const kick = new tone.MembraneSynth({
            pitchDecay: 0.85,
            octaves: 6,
            envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.1 }
        }).toDestination();

        const snare = new tone.NoiseSynth({
            noise: { type: 'white' },
            envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.1 }
        }).toDestination();

        const hat = new tone.MetalSynth({
            frequency: 250,
            envelope: { attack: 0.001, decay: 0.06, release: 0.01 },
            harmonicity: 5.1,
            modulationIndex: 32,
            resonance: 4000,
            octaves: 1.5
        }).toDestination();
        hat.volume.value = -12;

        const bass = new tone.MonoSynth({
            oscillator: { type: 'sawtooth'},
            filter: { Q: 3, type: 'lowpass', rolloff: -24},
            envelope: { attack: 0.01, decay: 0.2, sustain: 0.2, release: 0.2},
            filterEnvelope: {attack: 0.01, decay: 0.15, sustain: 0.1, baseFrequency: 80, octaves: 3},
        }).toDestination();

        const lead = new tone.PolySynth(tone.Synth, {
            oscillator: {type: 'triangle'},
            envelope: {attack: 0.02, decay: 0.2, sustain: 0.3, release: 0.5},
        }).toDestination();

        synthsRef.current = {kick, snare, hat, bass, lead};
        recorderRef.current = recorder;

        if (onAnalyserReady) {
            onAnalyserReady(analyser);
        }

        const bassNotes = [
            'C2',
            'C2',
            'E2',
            'C2',
            'F2',
            'F2',
            'G2',
            'A1'
        ];

        const seq = new tone.Sequence(
            (time, step) => {
                tone.getDraw().schedule(() => setCurrentStep(step), time);
                const g = gridRef.current;
                if (g[0][step]) kick.triggerAttackRelease('C1', '8n', time);
                if (g[1][step]) snare.triggerAttackRelease('16n', time);
                if (g[2][step]) hat.triggerAttackRelease('32n', time);
                if (g[3][step]) bass.triggerAttackRelease(bassNotes[step % bassNotes.length], '16n', time);
            },
            [...Array(16).keys()],
            '16n'
        );

        seqRef.current = seq;

        return () => {
            seq.dispose();
            kick.dispose();
            snare.dispose();
            hat.dispose();
            bass.dispose();
            lead.dispose();
            recorder.dispose();
            tone.getTransport().start();
        };
    }, [onAnalyserReady]);

    useEffect(() => {
        tone.getTransport().bpm.value = bpm;
    }, [bpm]);

    const playSynthNote = async (note) => {
        await tone.start();
        synthsRef.current?.lead.triggerAttackRelease(note, '8n');
        setActiveNote(note);
        setTimeout(() => setActiveNote(null), 150);
    };

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.repeat || e.target.tagName === 'INPUT') return;
            const found = NOTES.find((n) => n.key === e.key.toLowerCase());
            if (found) playSynthNote(found.note);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const togglePlay = async () => {
        await tone.start();
        if (isPlaying) {
            tone.getTransport().stop();
            seqRef.current?.stop();
            setCurrentStep(-1);
            setIsPlaying(false);
        } else {
            tone.getTransport().start();
            seqRef.current?.start(0);
            setIsPlaying(true);
        }
    };

    const toggleCell = (row, col) => {
        setGrid((prev) =>
            prev.map((r, rIdx) =>
                rIdx === row ? r.map((cell, cIdx) => (cIdx === col ? (cell ? 0 : 1) : cell)) : r
            )
        );
    };

    const toggleRecord = async () => {
        tone.start();
        if (!isRecording) {
            recorderRef.current?.start();
            setIsRecording(true);
        } else {
            const blob = await recorderRef.current?.stop();
            setIsRecording(false);
            if (blob) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `synth-session-${Date.now()}.webm`;
                a.click();
                URL.revokeObjectURL(url);
            }
        }
    };

    return (
        <div style={panelStyle}>
            <div style={topBarStyle}>
                <button onClick={togglePlay} style={btnStyle(isPlaying ? '#38bdf8' : '#1a5f7c')}>
                    {isPlaying ? 'Stop Loop' : 'Play Loop'}
                </button>

                <label style={{ color: '#94a3b8', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    BPM: {bpm}
                    <input
                        type="range"
                        min="80"
                        max="165"
                        value={bpm}
                        onChange={(e) => setBpm(Number(e.target.value))}
                    />
                </label>

                <button onClick={toggleRecord} style={btnStyle(isRecording ? '#ef4444' : '#1e293b')}>
                    {isRecording ? 'Stop & Export Audio' : 'Record & Export'}
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', margin: '10px 0' }}>
                {TRACKS.map((track, rIdx) => (
                    <div key={track} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ width: '44px', fontSize: '11px', color: '#94a3b8' }}>{track}</span>
                        {grid[rIdx].map((active, cIdx) => (
                            <button
                                key={cIdx}
                                onClick={() => toggleCell(rIdx, cIdx)}
                                style={{
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '3px',
                                    border: currentStep === cIdx ? '1px solid #ffffff' : '1px solid #334155',
                                    backgroundColor: active ? '#38bdf8' : cIdx % 4 === 0 ? '#1e293b' : '#0f172a',
                                    cursor: 'pointer',
                                    padding: 0
                                }}
                            />
                        ))}
                    </div>
                ))}
            </div>

            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                {NOTES.map((n) => (
                    <button
                        key={n.note}
                        onClick={() => playSynthNote(n.note)}
                        style={{
                            padding: '8px 10px',
                            borderRadius: '4px',
                            border: '1px solid #38bdf8',
                            backgroundColor: activeNote === n.note ? '#38bdf8' : 'rgba(15, 23, 42, 0.9)',
                            color: activeNote === n.note ? '#0a0a0a' : '#e2e8f0',
                            fontSize: '11px',
                            cursor: 'pointer'
                        }}
                    >
                        {n.label} ({n.key.toUpperCase()})
                    </button>
                ))}
            </div>
        </div>
    );
}

const panelStyle = {
    position: 'fixed',
    bottom: '84px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 10,
    backgroundColor: 'rgba(10, 12, 16, 0.88)',
    backdropFilter: 'blur(8px)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    borderRadius: '10px',
    padding: '12px 16px',
    fontFamily: 'monospace'
};

const topBarStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px'
};

const btnStyle = (bg) => ({
    backgroundColor: bg,
    color: '#ffffff',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: '5px',
    padding: '6px 12px',
    fontSize: '12px',
    cursor: 'pointer'
});