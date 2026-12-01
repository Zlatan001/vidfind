import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { App as NativeApp } from '@capacitor/app';
import '@fontsource-variable/sora';
import '@fontsource-variable/manrope';
import './styles.css';
import { App } from './App';

if (Capacitor.isNativePlatform()) {
  // Android hardware back button.
  void NativeApp.addListener('backButton', ({ canGoBack }) => (canGoBack ? history.back() : NativeApp.exitApp()));
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
