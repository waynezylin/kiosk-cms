/**
 * Speech Synthesis Utility with error recovery, voice selection, and fallback mechanisms
 */

export interface SpeechOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

const DEFAULT_OPTIONS: Required<SpeechOptions> = {
  rate: 1,
  pitch: 1,
  volume: 1,
  onStart: () => {},
  onEnd: () => {},
  onError: () => {},
};

// Queue to manage speech synthesis requests
let speechQueue: Array<{ text: string; options: Required<SpeechOptions> }> = [];
let isSpeakingFlag = false;
let currentUtterance: SpeechSynthesisUtterance | null = null;

/**
 * Get available voices, with fallback to default
 */
function getVoices(): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return [];
  
  const voices = window.speechSynthesis.getVoices();
  
  // Try to get English voice
  if (voices.length > 0) {
    // Prefer native/local voices
    const nativeVoice = voices.find(
      (v) => v.localService && v.lang.startsWith('en')
    );
    if (nativeVoice) {
      console.log(`Using voice: ${nativeVoice.name}`);
      return [nativeVoice];
    }
    
    // Fall back to any English voice
    const englishVoice = voices.find((v) => v.lang.startsWith('en'));
    if (englishVoice) {
      console.log(`Using voice: ${englishVoice.name}`);
      return [englishVoice];
    }
  }
  
  console.warn('No suitable voice found, using default');
  return voices;
}

/**
 * Process the speech queue
 */
function processSpeechQueue(): void {
  if (isSpeakingFlag || speechQueue.length === 0) {
    return;
  }

  const { text, options } = speechQueue.shift()!;
  isSpeakingFlag = true;

  try {
    if (!('speechSynthesis' in window)) {
      console.error('Web Speech API not supported');
      options.onError('Web Speech API not supported');
      isSpeakingFlag = false;
      processSpeechQueue();
      return;
    }

    // Ensure pause is off before speaking
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = Math.max(0.1, Math.min(2, options.rate));
    utterance.pitch = Math.max(0.1, Math.min(2, options.pitch));
    utterance.volume = Math.max(0, Math.min(1, options.volume));

    // Set voice if available
    const voices = getVoices();
    if (voices.length > 0) {
      utterance.voice = voices[0];
    }

    currentUtterance = utterance;

    utterance.onstart = () => {
      console.log('Speech synthesis started');
      options.onStart();
    };

    utterance.onend = () => {
      console.log('Speech synthesis ended');
      currentUtterance = null;
      isSpeakingFlag = false;
      options.onEnd();
      
      // Process next item in queue
      setTimeout(() => {
        processSpeechQueue();
      }, 300);
    };

    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event.error);
      currentUtterance = null;
      isSpeakingFlag = false;

      // Handle specific errors
      if (
        event.error === 'synthesis-failed' ||
        event.error === 'network'
      ) {
        console.log(
          `Retrying speech synthesis after ${event.error} error...`
        );
        
        // Pause and resume to reset the synthesis engine
        try {
          if (window.speechSynthesis.speaking) {
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
          }
        } catch (e) {
          console.warn('Error pausing/resuming synthesis:', e);
        }

        // Re-queue with longer delay
        setTimeout(() => {
          speechQueue.unshift({ text, options });
          processSpeechQueue();
        }, 2000);
      } else {
        options.onError(event.error);
        
        // Process next item after error
        setTimeout(() => {
          processSpeechQueue();
        }, 300);
      }
    };

    window.speechSynthesis.speak(utterance);
  } catch (error) {
    console.error('Error in speech synthesis:', error);
    options.onError(String(error));
    currentUtterance = null;
    isSpeakingFlag = false;
    
    // Process next item in queue
    setTimeout(() => {
      processSpeechQueue();
    }, 300);
  }
}

/**
 * Speak text using Web Speech API with error recovery and queueing
 */
export function speakText(text: string, options: SpeechOptions = {}): boolean {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  try {
    // Check if Web Speech API is available
    if (!('speechSynthesis' in window)) {
      console.error('Web Speech API not supported in this browser');
      opts.onError('Web Speech API not supported');
      return false;
    }

    // Check if text is empty
    if (!text || text.trim().length === 0) {
      console.warn('Empty text provided to speakText');
      opts.onError('Empty text');
      return false;
    }

    // Add to queue
    speechQueue.push({ text, options: opts });
    console.log(`Added to queue. Queue length: ${speechQueue.length}`);

    // Process queue
    processSpeechQueue();

    return true;
  } catch (error) {
    console.error('Error initializing speech synthesis:', error);
    opts.onError(String(error));
    return false;
  }
}

/**
 * Cancel all ongoing speech synthesis and clear queue
 */
export function cancelSpeech(): void {
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch (e) {
    console.warn('Error canceling speech:', e);
  }
  
  currentUtterance = null;
  isSpeakingFlag = false;
  speechQueue = [];
}

/**
 * Check if speech synthesis is currently speaking
 */
export function isSpeaking(): boolean {
  if ('speechSynthesis' in window) {
    return window.speechSynthesis.speaking || isSpeakingFlag;
  }
  return false;
}

/**
 * Get current queue length (for debugging)
 */
export function getQueueLength(): number {
  return speechQueue.length;
}
