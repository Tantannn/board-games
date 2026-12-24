import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useContext } from 'react';
import { Button } from '../controls/Button';
import { TutorialContext } from './tutorialContext';

/** "Tour" button: highlights the real controls of the live table, step by step (driver.js). */
export const TourButton = () => {
  const info = useContext(TutorialContext);

  if (!info || info.tour.length === 0) return null;

  const start = () => {
    const { tour, labels } = info;
    const steps = tour.map((s) => ({
      ...(s.target ? { element: `[data-tour="${s.target}"]` } : {}),
      popover: { title: s.title, description: s.body },
    }));
    driver({
      steps,
      showProgress: true,
      progressText: '{{current}} / {{total}}',
      nextBtnText: labels.next,
      prevBtnText: labels.prev,
      doneBtnText: labels.done,
      popoverClass: 'ui-tour-pop',
      overlayOpacity: 0.7,
      stagePadding: 6,
      stageRadius: 10,
    }).drive();
  };

  return <Button size="sm" onClick={start}>{info.labels.tour}</Button>;
};
