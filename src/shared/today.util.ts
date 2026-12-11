export const APP_TIME_ZONE = "Europe/Kyiv";

export const getToday = () => Temporal.Now.plainDateISO(APP_TIME_ZONE);
