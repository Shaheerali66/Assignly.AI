let socket = null;
let activeToken = null;
let manualClose = false;
let pingTimer = null;
let reconnectTimer = null;
let reconnectAttempt = 0;

const listeners = new Set();

function buildWsUrl(token) {
    const envBase =
        import.meta.env?.VITE_API_URL || import.meta.env?.VITE_API_BASE_URL || '';
    let httpBase = envBase.trim().replace(/\/+$/, '').replace(/\/api$/i, '');

    if (!httpBase) {
        if (
            window.location.port === '5173' ||
            window.location.port === '5174' ||
            window.location.port === '3000'
        ) {
            httpBase = `http://${window.location.hostname}:8000`;
        } else {
            httpBase = window.location.origin;
        }
    }

    const wsBase = httpBase.replace(/^http/i, 'ws');
    return `${wsBase}/api/ws?token=${encodeURIComponent(token)}`;
}

function clearTimers() {
    if (pingTimer) {
        clearInterval(pingTimer);
        pingTimer = null;
    }
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
}

function notifyListeners(event, data) {
    listeners.forEach((cb) => {
        try {
            cb(event, data);
        } catch (err) {
            console.error('Realtime listener error:', err);
        }
    });
}

function openSocket(token) {
    if (!token) return;
    const ws = new WebSocket(buildWsUrl(token));
    socket = ws;

    ws.onopen = () => {
        reconnectAttempt = 0;
        clearTimers();
        pingTimer = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send('ping');
            }
        }, 25000);
    };

    ws.onmessage = (msgEvent) => {
        try {
            const payload = JSON.parse(msgEvent.data);
            if (!payload?.event || payload.event === 'pong') return;
            notifyListeners(payload.event, payload.data);
        } catch (err) {
            console.warn('Invalid WebSocket payload:', err);
        }
    };

    ws.onclose = (closeEvent) => {
        clearTimers();
        if (socket === ws) socket = null;

        // 1008 = Auth rejected/deactivated -> don't loop reconnect
        if (manualClose || !activeToken || closeEvent.code === 1008) {
            return;
        }

        const delay = Math.min(15000, 1000 * 2 ** reconnectAttempt);
        reconnectAttempt += 1;
        reconnectTimer = setTimeout(() => {
            if (!manualClose && activeToken) {
                openSocket(activeToken);
            }
        }, delay);
    };

    ws.onerror = () => {
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
            ws.close();
        }
    };
}

export function connectRealtime(token) {
    if (!token) {
        disconnectRealtime();
        return;
    }

    if (
        socket &&
        activeToken === token &&
        (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
        return;
    }

    manualClose = true;
    clearTimers();
    if (socket) {
        try {
            socket.close();
        } catch {
            // ignore close errors
        }
        socket = null;
    }

    manualClose = false;
    activeToken = token;
    reconnectAttempt = 0;
    openSocket(token);
}

export function disconnectRealtime() {
    manualClose = true;
    activeToken = null;
    reconnectAttempt = 0;
    clearTimers();
    if (socket) {
        try {
            socket.close();
        } catch {
            // ignore close errors
        }
        socket = null;
    }
}

export function onRealtimeEvent(listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}