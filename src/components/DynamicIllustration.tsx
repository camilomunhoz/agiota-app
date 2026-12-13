import { AnimatePresence, motion } from 'framer-motion';
import type { IllustrationPose } from '../types/domain';

import poseEles from '../assets/figma/pose-eles.svg';
import poseElaRicaLeft from '../assets/figma/pose-ela-rica-left.svg';
import poseElaRicaRight from '../assets/figma/pose-ela-rica-right.svg';
import poseEleRicoLeft from '../assets/figma/pose-ele-rico-left.svg';
import poseEleRicoRight from '../assets/figma/pose-ele-rico-right.svg';
import poseEleMagnataLeft from '../assets/figma/pose-ele-magnata-left.svg';
import poseEleMagnataRight from '../assets/figma/pose-ele-magnata-right.svg';
import poseElaMagnataLeft from '../assets/figma/pose-ela-magnata-left.svg';
import poseElaMagnataRight from '../assets/figma/pose-ela-magnata-right.svg';

interface DynamicIllustrationProps {
  pose: IllustrationPose;
}

const layerImgStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'contain',
  objectPosition: 'center bottom',
  display: 'block',
};

function PoseContent({ pose }: { pose: IllustrationPose }) {
  switch (pose) {
    case 'Eles':
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <img src={poseEles} alt="Ele e Ela equilibrados" style={layerImgStyle} />
        </div>
      );
    case 'ElaRica':
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <div style={{ position: 'absolute', inset: '1.31% 60.28% 0% 22.02%' }}>
            <img src={poseElaRicaLeft} alt="Ele" style={layerImgStyle} />
          </div>
          <div style={{ position: 'absolute', inset: '13.33% 16.33% 0% 44.72%' }}>
            <img src={poseElaRicaRight} alt="Ela rica" style={layerImgStyle} />
          </div>
        </div>
      );
    case 'EleRico':
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <div style={{ position: 'absolute', inset: '1.26% 38.92% 0% 18.05%' }}>
            <img src={poseEleRicoLeft} alt="Ele rico" style={layerImgStyle} />
          </div>
          <div style={{ position: 'absolute', inset: '13.65% 24.05% 0% 63.38%' }}>
            <img src={poseEleRicoRight} alt="Ela" style={layerImgStyle} />
          </div>
        </div>
      );
    case 'EleMagnata':
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <div style={{ position: 'absolute', inset: '15.51% 44.38% 0% 5.49%' }}>
            <img src={poseEleMagnataLeft} alt="Ele magnata" style={layerImgStyle} />
          </div>
          <div style={{ position: 'absolute', inset: '68.53% 3.55% 0% 58.8%' }}>
            <img src={poseEleMagnataRight} alt="Ela reverenciando" style={layerImgStyle} />
          </div>
        </div>
      );
    case 'ElaMagnata':
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <div style={{ position: 'absolute', inset: '64.74% 58.29% 0% 1.32%' }}>
            <img src={poseElaMagnataLeft} alt="Ele reverenciando" style={layerImgStyle} />
          </div>
          <div style={{ position: 'absolute', inset: '12.86% 3.16% 0% 43.35%' }}>
            <img src={poseElaMagnataRight} alt="Ela magnata" style={layerImgStyle} />
          </div>
        </div>
      );
  }
}

export function DynamicIllustration({ pose }: DynamicIllustrationProps) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: 336,
        aspectRatio: '238.344 / 130.648',
        margin: '0 auto',
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={pose}
          initial={{ opacity: 0, scale: 0.94, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: -4 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          style={{ width: '100%', height: '100%' }}
        >
          <PoseContent pose={pose} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
