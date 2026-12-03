import Navigation from '@/components/Navigation/Navigation';
import Hero from '@/components/Hero/Hero';
import Projects from '@/components/Projects/Projects';
import Skills from '@/components/Skills/Skills';
import Contact from '@/components/Contact/Contact';
import Footer from '@/components/Footer/Footer';
import { LOOK_SCRIPT } from '@/lib/lookScript';

export default function Home() {
  return (
    <>
      {/* Picks this visit's look before anything is painted. */}
      <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      <Navigation />
      <main>
        <Hero />
        <Projects />
        <Skills />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
