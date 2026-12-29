// Hero node field: a calm drift of points, lines between near neighbours, a pulse on press.
(function () {
    const canvas = document.getElementById('hero-canvas');
    const host = canvas && canvas.parentElement;
    const ctx = canvas && canvas.getContext('2d');
    if (!canvas || !host || !ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let points = [];
    let pulses = [];
    const pointer = { x: -9999, y: -9999, on: false };
    let frame = 0;
    let running = false;

    const layout = () => {
        const box = canvas.getBoundingClientRect();
        width = box.width;
        height = box.height;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(width * ratio));
        canvas.height = Math.max(1, Math.round(height * ratio));
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const count = Math.max(26, Math.min(72, Math.round((width * height) / 6800)));
        points = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.16,
            vy: (Math.random() - 0.5) * 0.16,
            r: 0.7 + Math.random() * 1.1,
        }));
    };

    const paint = (moving) => {
        ctx.clearRect(0, 0, width, height);
        const reach = width < 520 ? 104 : 148;
        const near = (x, y) => (pointer.on ? Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 170) : 0);

        for (let i = 0; i < points.length; i += 1) {
            const a = points[i];
            for (let j = i + 1; j < points.length; j += 1) {
                const b = points[j];
                const dist = Math.hypot(a.x - b.x, a.y - b.y);
                if (dist > reach) continue;
                let alpha = (1 - dist / reach) * 0.17;
                alpha += Math.max(near(a.x, a.y), near(b.x, b.y)) * 0.13;
                for (const pulse of pulses) {
                    const ring = pulse.age * 320;
                    const mid = Math.hypot((a.x + b.x) / 2 - pulse.x, (a.y + b.y) / 2 - pulse.y);
                    if (Math.abs(mid - ring) < 34) alpha += 0.22 * (1 - pulse.age);
                }
                ctx.strokeStyle = 'rgba(139, 196, 182, ' + Math.min(alpha, 0.42).toFixed(3) + ')';
                ctx.lineWidth = 0.7;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            }
        }

        for (const p of points) {
            const glow = near(p.x, p.y);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r + glow * 1.3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(160, 206, 194, ' + (0.26 + glow * 0.42).toFixed(3) + ')';
            ctx.fill();
        }

        for (const pulse of pulses) {
            ctx.beginPath();
            ctx.arc(pulse.x, pulse.y, pulse.age * 320, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(139, 196, 182, ' + (0.28 * (1 - pulse.age)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        if (moving) {
            for (const p of points) {
                p.x += p.vx;
                p.y += p.vy;
                if (p.x < -8) p.x = width + 8;
                if (p.x > width + 8) p.x = -8;
                if (p.y < -8) p.y = height + 8;
                if (p.y > height + 8) p.y = -8;
            }
            pulses = pulses.filter((pulse) => (pulse.age += 0.012) < 1);
        }
    };

    const tick = () => {
        paint(true);
        frame = window.requestAnimationFrame(tick);
    };

    const start = () => {
        if (running || calm.matches) return;
        running = true;
        frame = window.requestAnimationFrame(tick);
    };

    const stop = () => {
        running = false;
        window.cancelAnimationFrame(frame);
    };

    const onMove = (event) => {
        const box = canvas.getBoundingClientRect();
        pointer.x = event.clientX - box.left;
        pointer.y = event.clientY - box.top;
        pointer.on = true;
        if (calm.matches) paint(false);
    };

    const onLeave = () => {
        pointer.on = false;
        pointer.x = -9999;
        pointer.y = -9999;
        if (calm.matches) paint(false);
    };

    const onPress = (event) => {
        const box = canvas.getBoundingClientRect();
        pulses = pulses.concat({ x: event.clientX - box.left, y: event.clientY - box.top, age: 0 }).slice(-4);
        if (calm.matches) paint(false);
    };

    const settle = () => {
        layout();
        paint(false);
        if (!calm.matches) start();
    };

    settle();

    if (typeof ResizeObserver === 'function') {
        new ResizeObserver(() => settle()).observe(canvas);
    } else {
        window.addEventListener('resize', settle);
    }

    const onCalmChange = () => {
        if (calm.matches) {
            stop();
            paint(false);
        } else {
            start();
        }
    };

    if (calm.addEventListener) calm.addEventListener('change', onCalmChange);

    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onPress);
})();

// Tabs: one group of panels at a time.
document.querySelectorAll('.choices button').forEach((button) => {
    button.addEventListener('click', () => {
        const group = button.dataset.group;
        const value = button.dataset.value;
        document.querySelectorAll('.choices button[data-group="' + group + '"]').forEach((peer) => {
            peer.setAttribute('aria-pressed', peer === button ? 'true' : 'false');
        });
        document.querySelectorAll('.swap[data-group="' + group + '"]').forEach((panel) => {
            panel.hidden = panel.dataset.value !== value;
        });
    });
});

// Copy buttons.
document.querySelectorAll('.copy').forEach((button) => {
    const original = button.textContent;
    button.addEventListener('click', () => {
        const text = button.dataset.copy || '';
        const done = () => {
            button.textContent = 'Copied';
            window.setTimeout(() => { button.textContent = original; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, () => {
                button.textContent = 'Select and copy';
                window.setTimeout(() => { button.textContent = original; }, 1600);
            });
        } else {
            button.textContent = 'Select and copy';
            window.setTimeout(() => { button.textContent = original; }, 1600);
        }
    });
});
