import { redirect } from 'next/navigation';
export default function HomeRedirect() {
  redirect('/index.html');
}