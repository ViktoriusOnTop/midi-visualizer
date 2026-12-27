// based on https://radiant-shaders.com/shader/topographic
import React, { useEffect, useRef } from 'react';

const SimplexNoise = (function () {
    const F3 = 1 / 3;
    const G3 = 1 / 6;
    const grad3 = [
        Array(1, 1, 0), [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
        Array(1, 0, 1), [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
        Array(0, 1, 1), [0, -1, 1], [0, 1, -1], [0, -1, -1]
    ];
    function SimplexNoise(seed) {
        this.perm = new Uint8Array(512);
        this.permMod12 = new Uint8Array(512);
        const p = new Uint8Array(256);
        seed = seed || Math.random() * 65536;
        for (let i = 0; i < 256; i++) p[i] = i;
        for (let i = 255; i > 0; i--) {
            seed = (seed * 16807 + 0) % 2147483647;
            const j = seed % (i + 1);
            const tmp = p[i];
            p[i] = p[j];
            p[j] = tmp;
        }
        for (let i = 0; i < 512; i++) {
            this.perm[i] = p[i & 255];
            this.permMod12[i] = this.perm[i] % 12;
        }
    }
    SimplexNoise.prototype.noise3D = function (xin, yin, zin) {
        const perm = this.perm;
        const permMod12 = this.permMod12;
        let n0, n1, n2, n3;
        const s = (xin + yin + zin) * F3;
        const i = Math.floor(xin + s);
        const j = Math.floor(yin + s);
        const k = Math.floor(zin + s);
        const t = (i + j + k) * G3;
        const x0 = xin - (i - t);
        const y0 = yin - (j - t);
        const z0 = zin - (k - t);
        let i1, j1, k1, i2, j2, k2;
        if (x0 >= y0) {
            if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
            else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
            else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
        } else {
            if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
            else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
            else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        }
        const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
        const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
        const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
        const ii = i & 255, jj = j & 255, kk = k & 255;
        let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
        if (t0 < 0) n0 = 0;
        else { t0 *= t0; const g = grad3[permMod12[ii + perm[jj + perm[kk]]]]; n0 = t0 * t0 * (g[0] * x0 + g[1] * y0 + g[2] * z0); }
        let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
        if (t1 < 0) n1 = 0;
        else { t1 *= t1; const g = grad3[permMod12[ii + i1 + perm[jj + j1 + perm[kk + k1]]]]; n1 = t1 * t1 * (g[0] * x1 + g[1] * y1 + g[2] * z1); }
        let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
        if (t2 < 0) n2 = 0;
        else { t2 *= t2; const g = grad3[permMod12[ii + i2 + perm[jj + j2 + perm[kk + k2]]]]; n2 = t2 * t2 * (g[0] * x2 + g[1] * y2 + g[2] * z2); }
        let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
        if (t3 < 0) n3 = 0;
        else { t3 *= t3; const g = grad3[permMod12[ii + 1 + perm[jj + 1 + perm[kk + 1]]]]; n3 = t3 * t3 * (g[0] * x3 + g[1] * y3 + g[2] * z3); }
        return 32 * (n0 + n1 + n2 + n3);
    };
    return SimplexNoise;
})();
const EDGE_TABLE = [
    [],
    [[3, 2]],
    [[2, 1]],
    [[3, 1]],
    [[1, 0]],
    [[1, 0], [3, 2]],
    [[2, 0]],
    [[3, 0]],
    [[0, 3]],
    [[0, 2]],
    [[0, 3], [2, 1]],
    [[0, 1]],
    [[1, 3]],
    [[1, 2]],
    [[2, 3]],
    []
];
const COLORS = {
    coral: { r: 225, g: 45, b: 60 },
    amber: { r: 210, g: 165, b: 55 },
    gold:  { r: 45, g: 220, b: 115 }
};
function rgba(color, alpha) {
    return 'rgba(' + color.r + ',' + color.g + ',' + color.b + ',' + alpha + ')';
}
function blendColor(a, b, t) {
    return {
        r: Math.round(a.r + (b.r - a.r) * t),
        g: Math.round(a.g + (b.g - a.g) * t),
        b: Math.round(a.b + (b.b - a.b) * t)
    };
}
function interpolate(v1, v2, th) {
    if (Math.abs(v2 - v1) < 0.0001) return 0.5;
    return (th - v1) / (v2 - v1);
}
function edgePoint(edge, cx, cy, cw, ch, tl, tr, br, bl, th) {
    if (edge === 0) return [cx + interpolate(tl, tr, th) * cw, cy];
    if (edge === 1) return [cx + cw, cy + interpolate(tr, br, th) * ch];
    if (edge === 2) return [cx + interpolate(bl, br, th) * cw, cy + ch];
    return [cx, cy + interpolate(tl, bl, th) * ch];
}
export function AudioSimplexVisualizer({ externalAnalyser }) {
    const externalAnalyserRef = useRef(externalAnalyser);
    externalAnalyserRef.current = externalAnalyser;
    const canvasRef = useRef(null);
    const audioRef = useRef(null);
    const audioCtxRef = useRef(null);
    const analyzerRef = useRef(null);
    const dataRef = useRef(null);
    const urlRef = useRef(null);
    const handleFileChange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !audioRef.current) return;
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = URL.createObjectURL(file);
        audioRef.current.src = urlRef.current;
    };
    const handleAudioPlay = () => {
        if (!audioRef.current) return;
        if (!audioCtxRef.current) {
            const AudioCtx = window.AudioContext || window['webkitAudioContext'];
            const ac = new AudioCtx();
            const src = ac.createMediaElementSource(audioRef.current);
            const an = ac.createAnalyser();
            src.connect(an);
            an.connect(ac.destination);
            an.fftSize = 512;
            an.smoothingTimeConstant = 0.85;
            audioCtxRef.current = ac;
            analyzerRef.current = an;
            dataRef.current = new Uint8Array(an.frequencyBinCount);
        }
        if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume();
        }
    };
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const noise = new SimplexNoise(73);
        const dpr = window.devicePixelRatio || 1;
        let W = window.innerWidth;
        let H = window.innerHeight;
        let field = new Float32Array(0);
        let fieldCols = 0;
        let fieldRows = 0;
        const CELL_SIZE = 8;
        let NUM_CONTOURS = 14;
        const NOISE_SCALE = 0.003;
        let TIME_SPEED = 0.15;
        const LABEL_DENSITY = 0.003;
        let mouseX = W / 2;
        let mouseY = H / 2;
        let mouseActive = false;
        let mouseDown = false;
        let time = 0;
        let lastTime = 0;
        let rafId;
        const resize = () => {
            W = window.innerWidth;
            H = window.innerHeight;
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            canvas.style.width = W + 'px';
            canvas.style.height = H + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        const fbm = (x, y, z) => {
            let val = 0;
            let amp = 1;
            let freq = 1;
            let sum = 0;
            for (let o = 0; o < 4; o++) {
                val += noise.noise3D(x * freq, y * freq, z) * amp;
                sum += amp;
                amp *= 0.5;
                freq *= 2;
            }
            return val / sum;
        };
        const onMove = (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            mouseActive = true;
        };
        const onLeave = () => {
            mouseActive = false;
        };
        const onDown = (e) => {
            mouseDown = true;
            onMove(e);
        };
        const onUp = () => {
            mouseDown = false;
        };
        const onTouchStart = (e) => {
            e.preventDefault();
            mouseDown = true;
            mouseActive = true;
            mouseX = e.touches[0].clientX;
            mouseY = e.touches[0].clientY;
        };
        const onTouchMove = (e) => {
            e.preventDefault();
            mouseX = e.touches[0].clientX;
            mouseY = e.touches[0].clientY;
        };
        const onTouchEnd = () => {
            mouseDown = false;
            mouseActive = false;
        };
        const onMsg = (e) => {
            if (e.data && e.data.type === 'param') {
                if (e.data.name === 'NUM_CONTOURS') NUM_CONTOURS = Math.round(e.data.value);
                if (e.data.name === 'TIME_SPEED') TIME_SPEED = e.data.value;
            }
        };
        window.addEventListener('resize', resize);
        canvas.addEventListener('mousemove', onMove);
        canvas.addEventListener('mouseleave', onLeave);
        canvas.addEventListener('mousedown', onDown);
        canvas.addEventListener('mouseup', onUp);
        canvas.addEventListener('touchstart', onTouchStart, { passive: false });
        canvas.addEventListener('touchmove', onTouchMove, { passive: false });
        canvas.addEventListener('touchend', onTouchEnd);
        window.addEventListener('message', onMsg);
        resize();
        const draw = (ts) => {
            if (!lastTime) lastTime = ts;
            const dt = (ts - lastTime) / 1000;
            lastTime = ts;
            let rawBass = 0;
            let rawMids = 0;
            const an = externalAnalyserRef.current || analyzerRef.current;
            if (an && (!dataRef.current || dataRef.current.length !== an.frequencyBinCount)) {
                dataRef.current = new Uint8Array(an.frequencyBinCount);
            }
            const data = dataRef.current;

            if (an && data) {
                an.getByteFrequencyData(data);
                for (let i = 0; i < 10; i++) rawBass += data[i];
                for (let i = 10; i < 50; i++) rawMids += data[i];
                rawBass /= 10 * 255;
                rawMids /= 40 * 255;
            }

            const bass = Math.pow(Math.max(0, (rawBass - 0.05) / 0.95), 1.6);
            const mids = Math.pow(Math.max(0, (rawMids - 0.05) / 0.95), 1.5);

            time += dt * (0.08 + bass * 1.2);

            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(0, 0, W, H);

            const cols = Math.ceil(W / CELL_SIZE) + 1;
            const rows = Math.ceil(H / CELL_SIZE) + 1;
            if (cols !== fieldCols || rows !== fieldRows) {
                fieldCols = cols;
                fieldRows = rows;
                field = new Float32Array(cols * rows);
            }

            const cx = W / 2;
            const cy = H / 2;

            for (let j = 0; j < rows; j++) {
                for (let i = 0; i < cols; i++) {
                    const x = i * CELL_SIZE;
                    const y = j * CELL_SIZE;

                    const warpX = x * NOISE_SCALE + Math.sin(y * 0.008 + time * 2) * mids * 0.35;
                    const warpY = y * NOISE_SCALE + Math.cos(x * 0.008 + time * 2) * bass * 0.35;
                    let val = fbm(warpX, warpY, time);

                    if (data) {
                        const binX = Math.floor((i / cols) * 64);
                        const binY = Math.floor((j / rows) * 64);
                        const wave = ((data[binX] + data[binY]) / 510) * 0.55;
                        val += wave;
                    }

                    if (mouseActive) {
                        const md = Math.hypot(x - mouseX, y - mouseY);
                        const r = Math.min(W, H) * 0.2;
                        if (md < r) {
                            const f = 1 - md / r;
                            val += (mouseDown ? -0.5 : 0.5) * f * f;
                        }
                    }
                    field[j * cols + i] = val;
                }
            }
            for (let k = 0; k < field.length; k++) {
                field[k] = Math.max(0, Math.min(1, (field[k] + 0.15) / 1.5));
            }
            const labels = [];
            for (let c = 0; c < NUM_CONTOURS; c++) {
                const th = (c + 1) / (NUM_CONTOURS + 1);
                const col = th < 0.5
                    ? blendColor(COLORS.coral, COLORS.amber, th * 2)
                    : blendColor(COLORS.amber, COLORS.gold, (th - 0.5) * 2);
                const bassPulse = 1 + bass * 1.4;
                const baseA = Math.min(1, (0.25 + (1 - Math.abs(th - 0.5) * 2) * 0.45) * (1 + bass * 0.8));
                const isMajor = c % 5 === 0;
                const sharpA = baseA * (isMajor ? 1.0 : 0.8);
                const segments = [];
                for (let j = 0; j < rows - 1; j++) {
                    for (let i = 0; i < cols - 1; i++) {
                        const tl = field[j * cols + i];
                        const tr = field[j * cols + i + 1];
                        const br = field[(j + 1) * cols + i + 1];
                        const bl = field[(j + 1) * cols + i];
                        const idx = (tl >= th ? 8 : 0) | (tr >= th ? 4 : 0) | (br >= th ? 2 : 0) | (bl >= th ? 1 : 0);
                        const edges = EDGE_TABLE[idx];
                        if (!edges.length) continue;
                        const cellX = i * CELL_SIZE;
                        const cellY = j * CELL_SIZE;
                        for (let e = 0; e < edges.length; e++) {
                            const p1 = edgePoint(edges[e][0], cellX, cellY, CELL_SIZE, CELL_SIZE, tl, tr, br, bl, th);
                            const p2 = edgePoint(edges[e][1], cellX, cellY, CELL_SIZE, CELL_SIZE, tl, tr, br, bl, th);
                            segments.push(p1[0], p1[1], p2[0], p2[1]);
                            if (isMajor && Math.random() < LABEL_DENSITY) {
                                labels.push({
                                    x: (p1[0] + p2[0]) * 0.5,
                                    y: (p1[1] + p2[1]) * 0.5,
                                    angle: Math.atan2(p2[1] - p1[1], p2[0] - p1[0]),
                                    elevation: Math.round(th * 1000),
                                    color: col,
                                    alpha: sharpA * 0.6
                                });
                            }
                        }
                    }
                }
                if (segments.length) {
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    for (let s = 0; s < segments.length; s += 4) {
                        ctx.moveTo(segments[s], segments[s + 1]);
                        ctx.lineTo(segments[s + 2], segments[s + 3]);
                    }
                    ctx.strokeStyle = rgba(col, baseA * 0.25);
                    ctx.lineWidth = (isMajor ? 4.5 : 2.5) * bassPulse;
                    ctx.stroke();
                    ctx.beginPath();
                    for (let s = 0; s < segments.length; s += 4) {
                        ctx.moveTo(segments[s], segments[s + 1]);
                        ctx.lineTo(segments[s + 2], segments[s + 3]);
                    }
                    ctx.strokeStyle = rgba(col, sharpA);
                    ctx.lineWidth = (isMajor ? 1.2 : 0.6) * bassPulse;
                    ctx.stroke();
                }
            }
            const filtered = [];
            for (let i = 0; i < labels.length; i++) {
                const lbl = labels[i];
                if (lbl.x < 80 || lbl.x > W - 80 || lbl.y < 40 || lbl.y > H - 40) continue;
                if (!filtered.some((f) => Math.hypot(lbl.x - f.x, lbl.y - f.y) < 120)) {
                    filtered.push(lbl);
                }
            }
            ctx.font = '9px "SF Mono", "Fira Code", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let i = 0; i < filtered.length; i++) {
                const lbl = filtered[i];
                const text = lbl.elevation.toString();
                const tw = ctx.measureText(text).width + 6;
                let a = lbl.angle;
                if (a > Math.PI / 2) a -= Math.PI;
                if (a < -Math.PI / 2) a += Math.PI;
                ctx.save();
                ctx.translate(lbl.x, lbl.y);
                ctx.rotate(a);
                ctx.fillStyle = 'rgba(10, 10, 10, 0.85)';
                ctx.fillRect(-tw / 2, -6, tw, 12);
                ctx.fillStyle = rgba(lbl.color, lbl.alpha);
                ctx.fillText(text, 0, 0.5);
                ctx.restore();
            }
            const vGrad = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.3, cx, cy, Math.max(W, H) * 0.75);
            vGrad.addColorStop(0, 'rgba(10,10,10,0)');
            vGrad.addColorStop(1, 'rgba(10,10,10,0.4)');
            ctx.fillStyle = vGrad;
            ctx.fillRect(0, 0, W, H);
            rafId = requestAnimationFrame(draw);
        };
        rafId = requestAnimationFrame(draw);
        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', resize);
            canvas.removeEventListener('mousemove', onMove);
            canvas.removeEventListener('mouseleave', onLeave);
            canvas.removeEventListener('mousedown', onDown);
            canvas.removeEventListener('mouseup', onUp);
            canvas.removeEventListener('touchstart', onTouchStart);
            canvas.removeEventListener('touchmove', onTouchMove);
            canvas.removeEventListener('touchend', onTouchEnd);
            window.removeEventListener('message', onMsg);
            if (urlRef.current) URL.revokeObjectURL(urlRef.current);
            if (audioCtxRef.current) audioCtxRef.current.close();
        };
    }, []);
    const containerStyle = {
        position: 'relative',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        backgroundColor: '#0a0a0a'
    };
    const controlsStyle = {
        position: 'absolute',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        gap: '12px',
        alignItems: 'center',
        backgroundColor: 'rgba(15, 15, 15, 0.85)',
        padding: '10px 16px',
        borderRadius: '8px',
        border: '1px solid rgba(212, 165, 116, 0.25)'
    };
    return (
        <div style={containerStyle}>
            <canvas ref={canvasRef} style={{ display: 'block' }} />
            <div style={controlsStyle}>
                <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileChange}
                    style={{ color: '#d4a574', fontSize: '12px' }}
                />
                <audio ref={audioRef} controls onPlay={handleAudioPlay} />
            </div>
        </div>
    );

}
export default AudioSimplexVisualizer;
