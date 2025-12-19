import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MindARThree } from "mindar-image-three";
import { POIS } from "./pois.js";

let mindar, renderer, scene, camera;
let currentIndex = null;

const anchors = {}, models = {};
const $ = id => document.getElementById(id);

const controls = [$("btnInfo"), $("btnVideo"), $("btnAudio"), $("btnMap")];
const slidesEl = $("slides");
const mapMenu = $("mapMenu");

let slideIndex = 0, startX = 0;

function setControls(v) {
  controls.forEach(b => b.disabled = !v);
  if (!v) mapMenu.style.display = "none";
}

async function initAR() {
  mindar = new MindARThree({
    container: $("ar-container"),
    imageTargetSrc: "./targets/targets.mind",
    uiLoading: "no",
    uiScanning: "no",
    maxTrack: 1
  });

  renderer = mindar.renderer;
  scene = mindar.scene;
  camera = mindar.camera;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x333333, 2));
  const d = new THREE.DirectionalLight(0xffffff, 3);
  d.position.set(1, 2, 1);
  scene.add(d);

  Object.keys(POIS).forEach(i => {
    const idx = +i;
    const a = mindar.addAnchor(idx);
    anchors[idx] = a;

    a.onTargetFound = () => {
      currentIndex = idx;
      $("markerName").textContent = POIS[idx].name;
      setControls(true);

      if (!models[idx]) {
        new GLTFLoader().load(POIS[idx].modelUrl, g => {
          models[idx] = g.scene;
          a.group.add(g.scene);
        });
      } else {
        a.group.add(models[idx]);
      }
    };

    a.onTargetLost = () => {
      currentIndex = null;
      $("markerName").textContent = "Наведите камеру на страницу";
      setControls(false);
    };
  });
}

$("beginAR").onclick = async () => {
  $("perm").style.display = "none";
  await initAR();
  await mindar.start();
  renderer.setAnimationLoop(() => renderer.render(scene, camera));
  $("state").textContent = "AR запущен";
};

/* ===== СЛАЙДЕР ===== */
function renderSlides(images) {
  slidesEl.innerHTML = "";
  slideIndex = 0;
  images.forEach(src => {
    const d = document.createElement("div");
    d.className = "slide";
    d.innerHTML = `<img src="${src}">`;
    slidesEl.appendChild(d);
  });
  updateSlide();
}

function updateSlide() {
  slidesEl.style.transform = `translateX(${-slideIndex * 100}%)`;
}

$("prev").onclick = () => {
  slideIndex = Math.max(0, slideIndex - 1);
  updateSlide();
};

$("next").onclick = () => {
  slideIndex = Math.min(slidesEl.children.length - 1, slideIndex + 1);
  updateSlide();
};

slidesEl.addEventListener("touchstart", e => startX = e.touches[0].clientX);
slidesEl.addEventListener("touchend", e => {
  const dx = e.changedTouches[0].clientX - startX;
  if (dx > 40) $("prev").click();
  if (dx < -40) $("next").click();
});

/* ===== КНОПКИ ===== */
$("btnInfo").onclick = () => {
  const p = POIS[currentIndex];
  $("infoTitle").textContent = p.name;
  $("infoText").textContent = p.info.text;
  renderSlides(p.info.images);
  $("infoOverlay").style.display = "flex";
};

$("btnVideo").onclick = () => {
  const p = POIS[currentIndex];
  $("videoTitle").textContent = p.name;
  $("videoPlayer").src = p.videoUrl;
  $("videoOverlay").style.display = "flex";
};

$("btnAudio").onclick = () => {
  const p = POIS[currentIndex];
  $("audioTitle").textContent = p.name;
  $("audioPlayer").src = p.audioUrl;
  $("audioOverlay").style.display = "flex";
};

$("btnMap").onclick = () => {
  const btn = $("btnMap");
  const rect = btn.getBoundingClientRect();

  if (mapMenu.style.display === "flex") {
    mapMenu.style.display = "none";
    return;
  }

  mapMenu.style.display = "flex";
  const menuRect = mapMenu.getBoundingClientRect();

  mapMenu.style.left =
    rect.left + rect.width / 2 - menuRect.width / 2 + "px";

  mapMenu.style.top =
    rect.top - menuRect.height - 8 + "px";
};

$("openMap").onclick = () => {
  const loc = POIS[currentIndex].location;
  if (loc?.map) window.open(loc.map, "_blank");
  mapMenu.style.display = "none";
};

$("openPanorama").onclick = () => {
  const loc = POIS[currentIndex].location;
  if (loc?.panorama) window.open(loc.panorama, "_blank");
  mapMenu.style.display = "none";
};

document.querySelectorAll(".close").forEach(b => {
  b.onclick = () => {
    document.querySelectorAll(".overlay").forEach(o => o.style.display = "none");
    $("videoPlayer").pause();
    $("audioPlayer").pause();
  };
});

setControls(false);