const labels = [...document.querySelectorAll('.top-pick')];
const shots = [...document.querySelectorAll('.top-shot')];
let active = 0;

// 逆さでも読める文字は、選ばれるたびに半回転させる
function turn(shot) {
    const image = shot.querySelector('.top-shot-rotate');
    if (!image) return;
    const angle = Number(image.dataset.angle ?? 0) + 180;
    image.dataset.angle = angle;
    image.style.transform = `rotate(${angle}deg)`;
}

function select(index) {
    if (index === active) return;
    shots[active].classList.remove('is-active');
    active = index;
    labels[index].querySelector('input').checked = true;
    shots[index].classList.add('is-active');
    turn(shots[index]);
}

labels.forEach((label, index) => {
    const input = label.querySelector('input');
    input.addEventListener('change', () => select(index));
    label.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch') select(index);
    });
    // 選択中の言葉をもう一度押したときは change が起きないので、ここで回す
    label.addEventListener('pointerdown', () => {
        if (index === active) turn(shots[index]);
    });
});

// 再読み込みでブラウザが選択状態を復元した場合に、画像も合わせる
const restored = labels.findIndex((l) => l.querySelector('input').checked);
if (restored > 0) select(restored);
