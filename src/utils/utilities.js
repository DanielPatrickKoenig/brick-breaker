async function timeDelay (value, handler, params = []) {
    await new Promise(resolve => setTimeout(resolve, value));
    if (handler) handler(...params);
}

function getParam (name, url) {
    if (!url) url = window.location.href;
    name = name.replaceAll(/[[\]]/g, '\\$&');
    const regex = new RegExp('[?&]' + name + '(=([^&#]*)|&|#|$)'),
        results = regex.exec(url);
    if (!results) return null;
    if (!results[2]) return '';
    return decodeURIComponent(results[2].replaceAll('+', ' '));
}

function generateUUID () {
    return `${Math.random().toString().split('.').join('')}-${Math.random().toString().split('.').join('')}-${Math.random().toString().split('.').join('')}`;
}

export { timeDelay, getParam, generateUUID };