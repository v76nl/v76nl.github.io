// 技能の軌道図: 選択した項目を中央と下の説明欄に表示
const orbit = document.getElementById('orbit');
if (orbit) {
    const coreName = document.getElementById('orbit-name');
    const coreLevel = document.getElementById('orbit-level');
    const caption = document.getElementById('orbit-caption');
    const idle = {
        name: coreName.textContent,
        caption: caption.textContent,
    };
    const core = orbit.querySelector('.orbit-core');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    // 中央の文字は、いったん薄くしてから差し替えて戻す
    let current = null;
    let swapTimer = 0;
    const render = (state) => {
        coreName.textContent = state.name;
        coreLevel.textContent = state.level;
        if (state.level) coreLevel.dataset.level = state.level;
        else delete coreLevel.dataset.level;
        caption.textContent = state.caption;
    };
    const setState = (state) => {
        if (current === state.key) return;
        current = state.key;
        clearTimeout(swapTimer);
        if (calm.matches) {
            render(state);
            return;
        }
        core.classList.add('is-swapping');
        swapTimer = setTimeout(() => {
            render(state);
            core.classList.remove('is-swapping');
        }, 120);
    };
    const show = (chip) => {
        const { name, level, desc } = chip.dataset;
        setState({ key: name, name, level, caption: desc || '' });
    };
    const reset = () =>
        setState({
            key: null,
            name: idle.name,
            level: '',
            caption: idle.caption,
        });
    // 項目の間や拡大時の縁で mouseleave と mouseenter が連続しても
    // 表示が戻らないよう、リセットは少し遅らせる
    let resetTimer = 0;
    const scheduleReset = () => {
        clearTimeout(resetTimer);
        resetTimer = setTimeout(reset, 150);
    };
    const showNow = (chip) => {
        clearTimeout(resetTimer);
        show(chip);
    };
    orbit.querySelectorAll('.orbit-item').forEach((item) => {
        const chip = item.querySelector('.orbit-chip');
        // 拡大する chip ではなく、拡大しない li で出入りを判定する
        item.addEventListener('mouseenter', () => showNow(chip));
        item.addEventListener('mouseleave', scheduleReset);
        chip.addEventListener('focus', () => showNow(chip));
        chip.addEventListener('blur', scheduleReset);
        chip.addEventListener('click', () => showNow(chip));
    });

    // ホバー・フォーカス中は公転をなめらかに減速して止め、離れたら加速して再開する
    orbit.classList.add('is-eased');
    let hovering = false;
    let focused = false;
    let rate = 1;
    let frame = 0;
    let last = 0;
    const spins = () =>
        orbit
            .getAnimations({ subtree: true })
            .filter((a) => a.animationName === 'orbit-spin');
    const step = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        const target = hovering || focused ? 0 : 1;
        rate += (target - rate) * (1 - Math.exp(-dt / 0.2));
        if (Math.abs(target - rate) < 0.003) rate = target;
        spins().forEach((a) => (a.playbackRate = rate));
        frame = rate === target ? 0 : requestAnimationFrame(step);
    };
    const ease = () => {
        if (frame) return;
        last = performance.now();
        frame = requestAnimationFrame(step);
    };
    orbit.addEventListener('mouseenter', () => {
        hovering = true;
        ease();
    });
    orbit.addEventListener('mouseleave', () => {
        hovering = false;
        ease();
    });
    orbit.addEventListener('focusin', () => {
        focused = true;
        ease();
    });
    orbit.addEventListener('focusout', () => {
        focused = false;
        ease();
    });
}
