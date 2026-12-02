import { FAQ } from "@/components/FAQ";
import { FeedbackForm } from "@/components/FeedbackForm";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { MeetNomi } from "@/components/MeetNomi";
import { Navbar } from "@/components/Navbar";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <FeedbackForm />
        <MeetNomi />
        <HowItWorks />
        <FAQ />
      </main>
      <Footer />
    </>
  );
}
