'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import KioskDisplay from './components/KioskDisplay';
import Avatar from './components/Avatar';
import { speakText, cancelSpeech } from './lib/speechSynthesis';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

export default function Home() {
  const [kioskId, setKioskId] = useState<number | null>(null);
  const [kiosk, setKiosk] = useState<any>(null);
  const [media, setMedia] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAvatar, setShowAvatar] = useState(false);
  const pollIntervalRef = useRef<NodeJS.Timeout>(null);
  const kioskIdRef = useRef<number>(1);

  // Extract kiosk ID from URL params using window.location (client-side only)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const idParam = params.get('id');
      const newKioskId = idParam ? parseInt(idParam, 10) : 1;
      setKioskId(newKioskId);
      kioskIdRef.current = newKioskId;
      console.log(`Kiosk ID set to: ${newKioskId}`);
    }
  }, []);

  // Fetch kiosk config
  const fetchKioskConfig = useCallback(async (id: number) => {
    try {
      const response = await fetch(`${BACKEND_URL}/kiosk/${id}/config`);
      if (response.ok) {
        const data = await response.json();
        setKiosk(data);
        console.log(`Fetched kiosk ${id} config:`, data);
      } else {
        console.error(`Failed to fetch kiosk ${id} config:`, response.status);
      }
    } catch (error) {
      console.error(`Error fetching kiosk ${id} config:`, error);
    }
  }, []);

  // Fetch media items
  const fetchMedia = useCallback(async (id: number) => {
    try {
      const response = await fetch(`${BACKEND_URL}/kiosk/${id}/media`);
      if (response.ok) {
        const data = await response.json();
        console.log(`Fetched media for kiosk ${id}:`, data);
        setMedia(data || []);
      } else {
        console.error(`Failed to fetch media for kiosk ${id}:`, response.status);
      }
    } catch (error) {
      console.error(`Error fetching media for kiosk ${id}:`, error);
    }
  }, []);

  // Fetch announcements
  const fetchAnnouncements = useCallback(async (id: number) => {
    try {
      const response = await fetch(`${BACKEND_URL}/kiosk/${id}/announcements`);
      if (response.ok) {
        const data = await response.json();
        console.log(`Fetched announcements for kiosk ${id}:`, data);
        setAnnouncements(data || []);
      } else {
        console.error(`Failed to fetch announcements for kiosk ${id}:`, response.status);
      }
    } catch (error) {
      console.error(`Error fetching announcements for kiosk ${id}:`, error);
    }
  }, []);

  // Initial load and reset when kioskId changes
  useEffect(() => {
    if (kioskId !== null && kioskId > 0) {
      setLoading(true);
      setMedia([]);
      setAnnouncements([]);
      console.log(`Loading initial data for kiosk ${kioskId}`);
      
      Promise.all([fetchKioskConfig(kioskId), fetchMedia(kioskId), fetchAnnouncements(kioskId)])
        .then(() => {
          setLoading(false);
          console.log(`Finished loading initial data for kiosk ${kioskId}`);
        })
        .catch((err) => {
          console.error('Error during initial load:', err);
          setLoading(false);
        });
    }
  }, [kioskId, fetchKioskConfig, fetchMedia, fetchAnnouncements]);

  // Poll for updates every 5 seconds
  useEffect(() => {
    if (kioskId !== null && kioskId > 0) {
      // Clear any existing interval
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }

      console.log(`Starting polling for kiosk ${kioskId}`);

      // Set up polling interval
      pollIntervalRef.current = setInterval(async () => {
        const currentKioskId = kioskIdRef.current;
        try {
          const [announcementsRes, mediaRes] = await Promise.all([
            fetch(`${BACKEND_URL}/kiosk/${currentKioskId}/announcements`),
            fetch(`${BACKEND_URL}/kiosk/${currentKioskId}/media`)
          ]);

          if (announcementsRes.ok) {
            const announcementsData = await announcementsRes.json();
            console.log(`Polling: Fetched announcements for kiosk ${currentKioskId}:`, announcementsData);
            setAnnouncements(announcementsData || []);
          } else {
            console.error(`Polling: Failed to fetch announcements for kiosk ${currentKioskId}`);
          }

          if (mediaRes.ok) {
            const mediaData = await mediaRes.json();
            console.log(`Polling: Fetched media for kiosk ${currentKioskId}:`, mediaData);
            setMedia(mediaData || []);
          } else {
            console.error(`Polling: Failed to fetch media for kiosk ${currentKioskId}`);
          }
        } catch (error) {
          console.error(`Polling error for kiosk ${currentKioskId}:`, error);
        }
      }, 5000);
    }

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [kioskId]);

  // Show loading state while kioskId is being determined
  if (kioskId === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-white text-2xl">Initializing...</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-white text-2xl">Loading kiosk {kioskId}...</p>
      </div>
    );
  }

  if (!kiosk) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-white text-2xl">Kiosk {kioskId} not found. Check the kiosk ID.</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full bg-black">
      {/* Main kiosk display */}
      <KioskDisplay
        media={media}
        displayTime={kiosk.display_time || 5}
        kioskId={kioskId}
      />

      {/* Announcements overlay - z-40 */}
      {announcements.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-black via-black/90 to-transparent">
          {announcements.map((announcement, idx) => (
            <AnnouncementBanner key={`${announcement.id}-${idx}`} announcement={announcement} />
          ))}
        </div>
      )}

      {/* Avatar button - z-50 (higher than announcements) */}
      <button
        onClick={() => setShowAvatar(true)}
        className="fixed bottom-8 right-8 z-50 flex items-center justify-center w-16 h-16 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg transition-colors"
        aria-label="Open avatar"
      >
        <span className="text-white text-2xl">💬</span>
      </button>

      {/* Avatar modal - z-50 */}
      {showAvatar && (
        <Avatar
          kioskId={kioskId}
          onClose={() => setShowAvatar(false)}
          backendUrl={BACKEND_URL}
        />
      )}
    </div>
  );
}

function AnnouncementBanner({ announcement }: { announcement: any }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speechFailed, setSpeechFailed] = useState(false);
  const hasPlayedRef = useRef(false);
  const replayTimeoutRef = useRef<NodeJS.Timeout>(null);

  const playAnnouncement = useCallback(() => {
    setIsPlaying(true);
    setSpeechFailed(false);
    
    speakText(announcement.announcement_text, {
      rate: 1,
      pitch: 1,
      volume: 1,
      onStart: () => {
        console.log('Announcement speech started:', announcement.title);
        setIsPlaying(true);
        setSpeechFailed(false);
      },
      onEnd: () => {
        console.log('Announcement speech ended:', announcement.title);
        setIsPlaying(false);
        
        // Schedule auto-replay after 5 seconds
        replayTimeoutRef.current = setTimeout(() => {
          console.log('Auto-replaying announcement:', announcement.title);
          playAnnouncement();
        }, 5000);
      },
      onError: (error) => {
        console.error('Announcement speech error:', error);
        setIsPlaying(false);
        setSpeechFailed(true);
        
        // Schedule auto-replay even on error
        replayTimeoutRef.current = setTimeout(() => {
          console.log('Auto-replaying announcement after error:', announcement.title);
          playAnnouncement();
        }, 5000);
      },
    });
  }, [announcement.announcement_text, announcement.title]);

  // Auto-play on mount (only once)
  useEffect(() => {
    if (!hasPlayedRef.current) {
      hasPlayedRef.current = true;
      // Play with a slight delay to ensure DOM is ready
      const timer = setTimeout(() => {
        playAnnouncement();
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [playAnnouncement]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelSpeech();
      if (replayTimeoutRef.current) {
        clearTimeout(replayTimeoutRef.current);
      }
    };
  }, []);

  const handleManualPlay = () => {
    // Clear any pending auto-replay
    if (replayTimeoutRef.current) {
      clearTimeout(replayTimeoutRef.current);
    }
    cancelSpeech();
    playAnnouncement();
  };

  return (
    <div className="p-6 text-white space-y-3">
      <h3 className="text-2xl font-bold">{announcement.title}</h3>
      <p className="text-lg leading-relaxed">{announcement.announcement_text}</p>
      
      {/* Show status indicator if speech failed */}
      {speechFailed && (
        <div className="mt-2 px-3 py-2 bg-red-600/30 border border-red-500 rounded text-sm">
          ⚠ Audio unavailable - please read the text above
        </div>
      )}
      
      <button
        onClick={handleManualPlay}
        disabled={isPlaying}
        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded text-sm font-medium transition-colors"
        title="Click to play announcement"
      >
        {isPlaying ? '🔊 Playing...' : '🔊 Play Again'}
      </button>
    </div>
  );
}