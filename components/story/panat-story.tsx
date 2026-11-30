// Composer for the scroll story that follows the quote section on /panat.
// Phase 4: every chapter is its own website. The wrappers carry data-chapter (colour tokens in
// styles/story-motion.css) so each chapter and the transition INTO it share one palette. The transitions hand
// over palettes: quote paper → dark void (01), dark void → colour fields (02), colour fields → cream/chili (03).
import '@/styles/story-motion.css';
import '@/styles/story-software.css';
import '@/styles/story-founder.css';
import '@/styles/story-wendico.css';
import '@/styles/story-wendapply.css';
import '@/styles/story-restaurant-more.css';
import StoryMotion from '@/components/story/story-motion';
import StoryTransition from '@/components/story/story-transition';
import SoftwareSection from '@/components/story/software-section';
import FounderSection from '@/components/story/founder-section';
import RestaurantSection from '@/components/story/restaurant-section';

export default function PanatStory() {
  return (
    <div className="story" id="story">
      <StoryMotion />
      <StoryTransition index="01" label="Software Projects" variant="blinds" />
      <div className="story-chapter" data-chapter="software">
        <SoftwareSection />
      </div>
      <StoryTransition index="02" label="Founder & CEO" variant="collide" />
      <div className="story-chapter" data-chapter="founder">
        <FounderSection />
      </div>
      <StoryTransition index="03" label="Restaurant" variant="stamp" />
      <div className="story-chapter" data-chapter="restaurant">
        <RestaurantSection />
      </div>
    </div>
  );
}
