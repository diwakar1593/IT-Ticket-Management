
import { useEffect, useState } from "react";
import { Clock, AlertTriangle, AlertCircle } from "lucide-react";

const TOKEN_KEY = "accessToken";
const WARNING_THRESHOLD = 120;

const getTokenExpiry = (): number | null => {
    const token = sessionStorage.getItem(TOKEN_KEY);

    if (!token) return null;

    try {
        const payload = token.split(".")[1];

        if (!payload) return null;

        const base64 = payload
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const padded = base64.padEnd(
            Math.ceil(base64.length / 4) * 4,
            "="
        );

        const decoded = JSON.parse(atob(padded));

        if (typeof decoded.exp !== "number") {
            return null;
        }

        return decoded.exp * 1000;
    } catch {
        return null;
    }
};

const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(remainingSeconds).padStart(2, "0"),
    ].join(":");
};

const SessionExpiryButton = () => {
    const [expiryTime, setExpiryTime] = useState<number | null>(null);
    const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        const expiry = getTokenExpiry();

        setExpiryTime(expiry);

        if (!expiry) {
            setRemainingSeconds(null);
            return;
        }

        const updateTimer = () => {
            const remaining = Math.max(
                0,
                Math.floor((expiry - Date.now()) / 1000)
            );

            setRemainingSeconds(remaining);
        };

        updateTimer();

        const interval = window.setInterval(updateTimer, 1000);

        return () => window.clearInterval(interval);
    }, []);

    if (remainingSeconds === null || expiryTime === null) {
        return null;
    }

    const isExpired = remainingSeconds <= 0;
    const isWarning =
        remainingSeconds > 0 &&
        remainingSeconds <= WARNING_THRESHOLD;

    const buttonStyle = isExpired
        ? "border-red-200 bg-red-50 text-red-700"
        : isWarning
            ? "border-amber-200 bg-amber-50 text-amber-700"
            : "border-slate-200 bg-white text-slate-700";

    const expiryDate = new Date(expiryTime).toLocaleTimeString(
        "en-IN",
        {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        }
    );

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setExpanded((current) => !current)}
                aria-expanded={expanded}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition hover:shadow-sm ${buttonStyle}`}
            >
                {isExpired ? (
                    <AlertCircle size={17} />
                ) : isWarning ? (
                    <AlertTriangle size={17} />
                ) : (
                    <Clock size={17} />
                )}

                <span>
                    {isExpired
                        ? "Session expired"
                        : `Session ${formatTime(remainingSeconds)}`}
                </span>
            </button>

            {expanded && (
                <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
                    <h3 className="font-semibold text-slate-800">
                        Session Information
                    </h3>

                    <div className="mt-3 space-y-3">
                        <div>
                            <p className="text-xs text-slate-500">
                                Remaining time
                            </p>

                            <p className={`mt-1 text-xl font-bold ${
                                isExpired
                                    ? "text-red-600"
                                    : isWarning
                                        ? "text-amber-600"
                                        : "text-slate-800"
                            }`}>
                                {isExpired
                                    ? "Expired"
                                    : formatTime(remainingSeconds)}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-slate-500">
                                Token expiry time
                            </p>

                            <p className="mt-1 text-sm font-medium text-slate-700">
                                {expiryDate}
                            </p>
                        </div>

                        {isExpired ? (
                            <p className="text-xs text-red-600">
                                Your access token has reached its expiry time.
                                Please log in again if access is rejected.
                            </p>
                        ) : isWarning ? (
                            <p className="text-xs text-amber-600">
                                Your session is about to expire. Save your work.
                            </p>
                        ) : (
                            <p className="text-xs text-slate-500">
                                Your session is currently within its token
                                validity period.
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setExpanded(false)}
                        className="mt-4 w-full rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                    >
                        Close
                    </button>
                </div>
            )}
        </div>
    );
};

export default SessionExpiryButton;
