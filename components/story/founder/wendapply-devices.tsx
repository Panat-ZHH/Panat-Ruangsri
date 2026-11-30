// WendApply case study – browser + phone device frames (pure markup + CSS, 2.5D tilt driven by wendapply-director).
// Every screenshot is shown COMPLETE (object-fit: contain on a matching background) – never cropped.
import Image from 'next/image';
import { WA_SCREENS } from './wendapply-data';

export default function WendApplyDevices() {
  return (
    <div className="wa-devarea">
      <div className="wa-devfit">
        <div className="wa-devices" data-screen="site">
          <div className="wa-browser">
            <div className="wa-browser__bar" aria-hidden="true">
              <span className="wa-browser__dots"><i /><i /><i /></span>
              <span className="wa-browser__url">
                {WA_SCREENS.map((s) => (
                  <span key={s.key} className="wa-browser__urltext" data-for={s.key}>{s.url}</span>
                ))}
              </span>
            </div>
            <div className="wa-browser__screen">
              {WA_SCREENS.map((s) => (
                <Image
                  key={s.key}
                  className="wa-shot"
                  data-for={s.key}
                  src={s.src}
                  width={s.width}
                  height={s.height}
                  alt={s.alt}
                  sizes="(max-width: 999px) 92vw, 46vw"
                  loading="lazy"
                />
              ))}
            </div>
          </div>
          <div className="wa-phone">
            <div className="wa-phone__screen">
              <Image
                className="wa-shot wa-shot--phone"
                src="/story/founder/wendapply-site-m.webp"
                width={780}
                height={1688}
                alt="wendapply.ch landing page on a phone"
                sizes="(max-width: 999px) 30vw, 12vw"
                loading="lazy"
              />
            </div>
          </div>
          <p className="wa-devices__note mono" aria-hidden="true">Demo data · public pages</p>
        </div>
      </div>
    </div>
  );
}
