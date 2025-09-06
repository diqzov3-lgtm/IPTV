import React, { useEffect, useRef } from 'react';
import Hls from 'hls.js';
import mpegts from 'mpegts.js';

interface Props {
  url: string;
}

const Player: React.FC<Props> = ({ url }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current!;
    let hls: Hls | null = null;
    let tsPlayer: any = null;
    if (url.endsWith('.m3u8') && Hls.isSupported()) {
      hls = new Hls();
      hls.loadSource(url);
      hls.attachMedia(video);
    } else if (url.endsWith('.ts') && mpegts.getFeatureList().mseLivePlayback) {
      tsPlayer = mpegts.createPlayer({ type: 'mpegts', url });
      tsPlayer.attachMediaElement(video);
      tsPlayer.load();
      tsPlayer.play();
    } else {
      video.src = url;
    }
    return () => {
      hls?.destroy();
      tsPlayer?.destroy();
    };
  }, [url]);

  return <video ref={videoRef} controls autoPlay className="w-full h-full" />;
};

export default Player;
