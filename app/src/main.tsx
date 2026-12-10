import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { PhoneFrame, shouldFrame } from './shell/PhoneFrame';

// On a wide browser (the hosted web app), show the app inside a phone; the app itself then boots in the iframe.
const native = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
const framed = shouldFrame({ native, isTop: window.self === window.top, width: window.innerWidth, search: location.search });

// Inside the frame the app is a phone screen: no desktop scrollbars.
if (window.self !== window.top) document.documentElement.classList.add('in-phone');

createRoot(document.getElementById('root')!).render(<StrictMode>{framed ? <PhoneFrame /> : <App />}</StrictMode>);
