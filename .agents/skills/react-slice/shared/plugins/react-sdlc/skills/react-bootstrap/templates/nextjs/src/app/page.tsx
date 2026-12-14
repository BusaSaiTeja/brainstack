import Link from 'next/link';
import { Counter } from './counter';

export default function Home() {
  return <main><h1>{'{{PROJECT_NAME}}'}</h1><p>Record the product requirements before adding business operations.</p><Counter /><p><Link href="/about/">About this starter</Link></p></main>;
}
