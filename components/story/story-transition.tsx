// STUB – owned by the motion builder.
export type StoryTransitionProps = { index: string; label: string; variant: 'wipe' | 'marquee' | 'mask' | 'split' };
export default function StoryTransition({ index, label }: StoryTransitionProps) {
  return <div className="story-transition" aria-hidden="true"><span>{index}</span> <span>{label}</span></div>;
}
