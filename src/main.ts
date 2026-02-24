import "./style.css";
import "@babylonjs/loaders/OBJ";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";

import {
  Engine,
  UniversalCamera,
  MeshBuilder,
  StandardMaterial,
  Texture,
  Color3, 
  Scene, 
  Vector3, 
  DirectionalLight,
  ShadowGenerator,
  DynamicTexture,
  TransformNode,
  Animation
} from "@babylonjs/core";

const main = async () => {
  const canvas = document.querySelector<HTMLCanvasElement>("#renderCanvas");
  if (!canvas) return;

  const engine = new Engine(canvas);
  const scene = new Scene(engine);
  scene.ambientColor = new Color3(0.5, 0.5, 0.5);
  scene.collisionsEnabled = true;
  scene.gravity= new Vector3(0, -0.2, 0);

  const dirlight = new DirectionalLight("dirlight", new Vector3(-1, -2, -1), scene);
  dirlight.position = new Vector3(50, 100, 50);
  dirlight.intensity = 0.8;

  const shadowGen = new ShadowGenerator(1024, dirlight);

  // Ground
  const ground = MeshBuilder.CreateGround(
    "ground",
    { width: 20, height: 20 },
    scene
  );
  ground.checkCollisions = true;

  const groundMat = new StandardMaterial("groundMat", scene);
  const texture = new Texture("/assets/ground.jpeg", scene);
  texture.uScale = 10;
  texture.vScale = 10;

  groundMat.diffuseTexture = texture;
  ground.material = groundMat;
  ground.receiveShadows = true;

  const result = await ImportMeshAsync(
    "/assets/models/jalopy.obj",
    scene
  );

  // IMPORTANT: OBJ often has multiple meshes
  result.meshes.forEach((mesh) => {
  mesh.scaling = new Vector3(0.01, 0.01, 0.01);
  mesh.position = new Vector3(2, -0.2, 0);
  mesh.rotation = new Vector3(0, 5, 0);
  mesh.receiveShadows = true;
  shadowGen.addShadowCaster(mesh);

  if (mesh.material) {
    const mat = mesh.material as StandardMaterial;
    mat.specularColor = Color3.Black();
  }
  });
  

  const carRoot = new TransformNode("carRoot", scene);
  result.meshes.forEach(mesh =>{
      mesh.parent = carRoot;
  });
  carRoot.position = new Vector3(0, 0.25, 0);
  carRoot.scaling = new Vector3(1, 1, 1);


  const box = MeshBuilder.CreateBox("box", { size: 0.5 });
  box.position = new Vector3(0, 0.25, 0);
  const labelPlane = MeshBuilder.CreatePlane(
    "sotiny",
    {width: 4, height: 1},
    scene
  );

  const bounds = carRoot.getHierarchyBoundingVectors();
  const height = bounds.max.y - bounds.min.y;
  
  labelPlane.position = new Vector3(0, height + 0.5, 0);
  labelPlane.position = new Vector3(2, 1.5, 0); // adjust height above jalopy
  labelPlane.scaling  = new Vector3(0.5, 0.5, 0.5);
  labelPlane.parent = carRoot;


  const dynamicTexture = new DynamicTexture(
    "tinytexture",
    {width: 1024, height: 256},
    scene,
    false
  );
  dynamicTexture.hasAlpha = true;
  dynamicTexture.drawText(
    "tis so tiny!",
    null,
    180,
    "bold 120px Comic Sans",
    "white",
    "black",
    true
  );
  const labelMaterial = new StandardMaterial("labelMat", scene);
  labelMaterial.diffuseTexture = dynamicTexture;
  labelMaterial.emissiveColor = new Color3(1, 0, 0);
  labelMaterial.backFaceCulling = false;

  labelPlane.material = labelMaterial;


  

  //const spot = new SpotLight("spot", new Vector3(0, 30, 10), new Vector3(0, -0.5, 0), Math.PI / 2, 2, scene);
  //spot.intensity = 2
  const camera = new UniversalCamera("playerCam", new Vector3(0,2,-10), scene);
  scene.activeCamera = camera;
  scene.onPointerDown = () => {
    canvas.requestPointerLock();
  }
  camera.applyGravity = true;
  camera.checkCollisions = true;
  camera.ellipsoid = new Vector3(1, 1, 1);
  //scene.createDefaultCameraOrLight(true, true, true);
  //scene.createDefaultEnvironment();

  camera.setTarget(Vector3.Zero());
  camera.attachControl(canvas, true);
// WASD
  camera.keysUp.push(87);
  camera.keysDown.push(83);
  camera.keysLeft.push(65);
  camera.keysRight.push(68);

  camera.speed = 0.3;
  camera.angularSensibility = 4000;

  window.addEventListener("resize", () => engine.resize());
  engine.runRenderLoop(() => scene.render());


  let isCrouching = false;
  const standHeight = 2;
  const crouchHeight = 1;


function animateCrouch(toHeight: number, duration: number = 200) {
  const anim = new Animation(
    "crouchAnim",
    "position.y",
    60,
    Animation.ANIMATIONTYPE_FLOAT,
    Animation.ANIMATIONLOOPMODE_CONSTANT
  );

  anim.setKeys([
    { frame: 0, value: camera.position.y },
    { frame: duration / 16.6667, value: toHeight } // 16.6667ms per frame at 60fps
  ]);

  camera.animations = [];
  camera.animations.push(anim);
  scene.beginAnimation(camera, 0, duration / 16.6667, false);

  // Also animate ellipsoid instantly or smoothly
  camera.ellipsoid = new Vector3(1, toHeight / standHeight, 1);
}


  window.addEventListener("keydown", (evt) => {
    if (evt.key === "Control") {
      isCrouching = true;
      animateCrouch(crouchHeight);
    }
  });
  window.addEventListener("keyup", (evt) => {
    if (evt.key === "Control") {
      isCrouching = false;
      animateCrouch(standHeight);
    }
  });



};

main();