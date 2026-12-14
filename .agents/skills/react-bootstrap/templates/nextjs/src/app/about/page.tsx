import Link from 'next/link';
export default function About() {
  return <main><h1>About this starter</h1><p>Hosting mode: {'{{HOSTING_MODE}}'}.</p><Link href="/">Home</Link></main>;
}
