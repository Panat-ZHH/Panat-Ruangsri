// Composer for the scroll story that follows the quote section on /panat.
// Owned by the orchestrator scaffold: section builders edit ONLY their own section file + CSS.
import '@/styles/story-motion.css';
import '@/styles/story-software.css';
import '@/styles/story-founder.css';
import '@/styles/story-restaurant-more.css';
import StoryMotion from '@/components/story/story-motion';
import StoryTransition from '@/components/story/story-transition';
import SoftwareSection from '@/components/story/software-section';
import FounderSection from '@/components/story/founder-section';
import RestaurantSection from '@/components/story/restaurant-section';
import MoreSection from '@/components/story/more-section';

export default function PanatStory() {
  return (
    <div className="story" id="story">
      <StoryMotion />
      <StoryTransition index="01" label="Software Projects" variant="wipe" />
      <SoftwareSection />
      <StoryTransition index="02" label="Founder & CEO" variant="marquee" />
      <FounderSection />
      <StoryTransition index="03" label="Restaurant" variant="mask" />
      <RestaurantSection />
      <StoryTransition index="04" label="More" variant="split" />
      <MoreSection />
    </div>
  );
}
