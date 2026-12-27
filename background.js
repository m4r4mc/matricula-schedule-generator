const abrir = () => chrome.tabs.create({ url: chrome.runtime.getURL("resultados.html") });
chrome.action.onClicked.addListener(abrir);
chrome.runtime.onMessage.addListener((m) => { if (m === "abrir-horarios") abrir(); });
