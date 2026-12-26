// The render quantum's time belongs to the audio clock, not the UI clock.
// Forward samples to the page only. Never monitor the microphone on speakers.
class Capture extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0][0]
    if (channel) this.port.postMessage({ samples: channel, time: currentFrame / sampleRate })
    return true
  }
}
registerProcessor('capture', Capture)
