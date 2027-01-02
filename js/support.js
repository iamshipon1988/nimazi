// Share the app itself, so friends arrive at prayer times.
document.getElementById('supportShare').addEventListener('click', async () => {
    const url = 'https://nimazi.com/';
    const status = document.getElementById('shareStatus');
    status.textContent = '';
    if (navigator.share) {
        try {
            await navigator.share({title: 'Nimazi', url});
            return;
        } catch (error) {
            if (error.name === 'AbortError') return;
        }
    }
    try {
        await navigator.clipboard.writeText(url);
        status.textContent = t('support.copied');
    } catch {
        status.textContent = url;
    }
});
