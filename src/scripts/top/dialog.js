// 作品の詳しい説明を開閉する。Esc とフォーカスの扱いは dialog 要素に任せる
document.querySelectorAll('[data-dialog]').forEach((button) => {
    const dialog = document.getElementById(button.dataset.dialog);
    button.addEventListener('click', () => {
        dialog.showModal();
        dialog.scrollTop = 0;
        document.documentElement.style.overflow = 'hidden';
    });
});

document.querySelectorAll('.top-dialog').forEach((dialog) => {
    // 中身は内側の要素が覆うので、dialog 自身が押されるのは背景だけ
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
        document.documentElement.style.overflow = '';
    });
});
