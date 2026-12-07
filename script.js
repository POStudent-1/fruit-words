const actionBtn = document.getElementById("action-btn");
const statusMessage = document.getElementById("status-message");
const fruitWord = document.getElementById("fruit-word");
const webcam = document.getElementById("webcam");

const MODEL_URL = "./model/";
const CONFIDENCE_THRESHOLD = 0.75;
const REQUIRED_FRAMES = 5;

let model = null;
let isScanning = false;
let currentCandidate = "";
let streakCount = 0;

function showStatus(text) {
  fruitWord.textContent = "";
  fruitWord.classList.add("hidden");
  statusMessage.textContent = text;
  statusMessage.classList.remove("hidden");
}

function showFruit(word) {
  statusMessage.textContent = "";
  statusMessage.classList.add("hidden");
  fruitWord.textContent = word;
  fruitWord.classList.remove("hidden");
}

function startScanning() {
  currentCandidate = "";
  streakCount = 0;
  isScanning = true;

  actionBtn.disabled = true;
  showStatus("Enséñame una fruta");
  window.requestAnimationFrame(predictLoop);
}

async function initApp() {
  actionBtn.disabled = true;

  try {
    const modelURL = MODEL_URL + "model.json";
    const metadataURL = MODEL_URL + "metadata.json";
    model = await tmImage.load(modelURL, metadataURL);

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });

    webcam.srcObject = stream;
    await webcam.play();

    startScanning();
  } catch (error) {
    showStatus("La cámara no funciona. Pide ayuda a un adulto.");
  }
}

async function predictLoop() {
  if (!isScanning || !model) {
    return;
  }

  const predictions = await model.predict(webcam);

  let topPrediction = predictions[0];
  for (let i = 1; i < predictions.length; i++) {
    if (predictions[i].probability > topPrediction.probability) {
      topPrediction = predictions[i];
    }
  }

  const isValidFruit =
    topPrediction &&
    topPrediction.className !== "Background" &&
    topPrediction.probability >= CONFIDENCE_THRESHOLD;

  if (isValidFruit) {
    if (topPrediction.className === currentCandidate) {
      streakCount += 1;
    } else {
      currentCandidate = topPrediction.className;
      streakCount = 1;
    }

    if (streakCount >= REQUIRED_FRAMES) {
      isScanning = false;
      showFruit(currentCandidate);
      actionBtn.textContent = "Otra fruta";
      actionBtn.disabled = false;
      return;
    }
  } else {
    currentCandidate = "";
    streakCount = 0;
  }

  window.requestAnimationFrame(predictLoop);
}

actionBtn.addEventListener("click", () => {
  if (!model) {
    initApp();
  } else if (!isScanning) {
    startScanning();
  }
});
