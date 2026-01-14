'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Image from 'next/image';

interface Media {
  id: number;
  format: 'image' | 'video';
  item_url: string;
  order: number;
  display_time: number;
}

interface KioskDisplayProps {
  media: Media[];
  displayTime: number;
  kioskId: number;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

// Helper function to determine if URL is external or local
const getMediaUrl = (url: string): string => {
  // Check if URL starts with http:// or https://
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  // Otherwise, treat as local path and prepend backend URL
  return `${BACKEND_URL}${url}`;
};

// Helper to check if two media arrays are identical
const areMediaArraysEqual = (a: Media[], b: Media[]): boolean => {
  if (a.length !== b.length) return false;
  return a.every((item, idx) => 
    item.id === b[idx].id && 
    item.item_url === b[idx].item_url &&
    item.order === b[idx].order &&
    item.format === b[idx].format &&
    item.display_time === b[idx].display_time
  );
};

export default function KioskDisplay({
  media,
  displayTime,
  kioskId,
}: KioskDisplayProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sortedMedia, setSortedMedia] = useState<Media[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<NodeJS.Timeout>(null);
  const prevKioskIdRef = useRef<number>(kioskId);
  const prevMediaRef = useRef<Media[]>([]);

  // Update sortedMedia only when media content actually changes
  useEffect(() => {
    if (!areMediaArraysEqual(media, prevMediaRef.current)) {
      const sorted = [...media].sort((a, b) => a.order - b.order);
      console.log(`KioskDisplay: Media changed (${sorted.length} items), updating carousel`);
      setSortedMedia(sorted);
      prevMediaRef.current = [...media];
    }
  }, [media]);

  // Reset carousel index when kioskId changes
  useEffect(() => {
    if (prevKioskIdRef.current !== kioskId) {
      console.log(`KioskDisplay: Kiosk changed from ${prevKioskIdRef.current} to ${kioskId}`);
      setCurrentIndex(0);
      prevKioskIdRef.current = kioskId;
    }
  }, [kioskId]);

  // Reset index if it exceeds the length of new media array
  useEffect(() => {
    if (sortedMedia.length > 0 && currentIndex >= sortedMedia.length) {
      console.log(`KioskDisplay: Index ${currentIndex} exceeds media length ${sortedMedia.length}, resetting to 0`);
      setCurrentIndex(0);
    }
  }, [sortedMedia.length]);

  // Handle media transitions with carousel timer
  useEffect(() => {
    if (sortedMedia.length === 0) {
      console.log('KioskDisplay: No media to display');
      return;
    }

    const currentMedia = sortedMedia[currentIndex];
    console.log(`KioskDisplay: Displaying media ${currentIndex + 1}/${sortedMedia.length}: ${currentMedia.item_url} (format: ${currentMedia.format})`);
    
    // Clear any existing timer before setting a new one
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // Skip timer for videos (they handle their own timing)
    if (currentMedia.format === 'video') {
      console.log(`KioskDisplay: Current media is video, skipping auto-advance timer`);
      return;
    }

    // Get display time for current item (in seconds) or use default
    const itemDisplayTime = currentMedia.display_time || displayTime;
    console.log(`KioskDisplay: Setting timer for ${itemDisplayTime}s before advancing`);
    
    // Set timeout to move to next item
    timerRef.current = setTimeout(() => {
      console.log(`KioskDisplay: Timer fired! Advancing to next media`);
      setCurrentIndex((prevIdx) => {
        const nextIdx = (prevIdx + 1) % sortedMedia.length;
        console.log(`KioskDisplay: Advanced from index ${prevIdx} to ${nextIdx}`);
        return nextIdx;
      });
    }, itemDisplayTime * 1000); // Convert seconds to milliseconds

    // Cleanup function
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [currentIndex, sortedMedia, displayTime]);

  // Handle video ended to move to next item
  const handleVideoEnded = useCallback(() => {
    console.log('KioskDisplay: Video ended, advancing to next media');
    setCurrentIndex((idx) => (idx + 1) % sortedMedia.length);
  }, [sortedMedia.length]);

  // Periodically send sensor data
  useEffect(() => {
    const sendSensorData = async () => {
      try {
        // Generate dummy sensor data
        const sensorData = {
          temperature: 20 + Math.random() * 5,
          humidity: 40 + Math.random() * 20,
          pressure: 1013 + Math.random() * 10,
          air_quality: 50 + Math.random() * 50,
          current: 0.5 + Math.random() * 1.5,
          voltage: 220 + Math.random() * 10,
        };

        await fetch(`${BACKEND_URL}/kiosk/${kioskId}/sensor-reading`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sensorData),
        });
      } catch (error) {
        console.error('Error sending sensor data:', error);
      }
    };

    // Send sensor data every 30 seconds
    const sensorInterval = setInterval(sendSensorData, 30000);
    return () => clearInterval(sensorInterval);
  }, [kioskId]);

  if (sortedMedia.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-white text-2xl">No media configured</p>
      </div>
    );
  }

  const currentMedia = sortedMedia[currentIndex];
  const isVideo = currentMedia.format === 'video';
  const mediaUrl = getMediaUrl(currentMedia.item_url);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* Media display */}
      <div className="relative w-full h-full">
        {isVideo ? (
          <video
            key={currentMedia.id}
            ref={videoRef}
            src={mediaUrl}
            className="w-full h-full object-cover"
            autoPlay
            onEnded={handleVideoEnded}
            muted
          />
        ) : (
          <div className="relative w-full h-full">
            <img
              key={currentMedia.id}
              src={mediaUrl}
              alt="Kiosk media"
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Media counter */}
      <div className="absolute top-4 right-4 text-white text-sm font-mono bg-black/50 px-3 py-1 rounded">
        {currentIndex + 1} / {sortedMedia.length}
      </div>
    </div>
  );
}