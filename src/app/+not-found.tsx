import { Redirect } from 'expo-router';

/** Bilinmeyen bağlantı (ör. başka bir uygulamadan gelen bozuk adres) ana ekrana düşer. */
export default function NotFound() {
  return <Redirect href="/" />;
}
