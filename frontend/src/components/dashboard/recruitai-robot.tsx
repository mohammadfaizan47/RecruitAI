
"use client"

import { Suspense, useEffect, useRef } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useAnimations, useGLTF } from "@react-three/drei"
import * as THREE from "three"

function RobotModel() {
  const group = useRef<THREE.Group>(null)
  const head = useRef<THREE.Bone | null>(null)

  const baseRotation = useRef({ x: 0, y: 0 })
  const pointer = useThree((state) => state.pointer)

  const { scene, animations } = useGLTF(
    "/models/recruitai-robot/blocky_08_robot.glb"
  )

  const { actions, names } = useAnimations(animations, group)

  useEffect(() => {
    scene.traverse((object) => {
      if (
        (object as THREE.Bone).isBone &&
        object.name === "mixamorigHead"
      ) {
        const bone = object as THREE.Bone
        head.current = bone

        baseRotation.current = {
          x: bone.rotation.x,
          y: bone.rotation.y,
        }
      }
    })

    const idleAnimation =
      names.find((name) => name.toLowerCase().includes("idle")) ??
      names[0]

    if (idleAnimation && actions[idleAnimation]) {
      actions[idleAnimation].reset().fadeIn(0.3).play()
    }

    return () => {
      if (idleAnimation) {
        actions[idleAnimation]?.fadeOut(0.3)
      }
    }
  }, [scene, actions, names])

  useFrame((_, delta) => {
    if (!head.current) return

    const targetY = baseRotation.current.y + pointer.x * 0.85
    const targetX = baseRotation.current.x - pointer.y * 0.55

    head.current.rotation.y = THREE.MathUtils.damp(
      head.current.rotation.y,
      targetY,
      12,
      delta
    )

    head.current.rotation.x = THREE.MathUtils.damp(
      head.current.rotation.x,
      targetX,
      12,
      delta
    )
  })

  return (
    <group ref={group} position={[0, -1.15, 0]} scale={1.1}>
      <primitive object={scene} />
    </group>
  )
}

export default function RecruitAIRobot() {
  return (
    <div className="h-full w-full">
      <Canvas
        camera={{ position: [0, 0, 5.5], fov: 35 }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={1.8} />
        <directionalLight position={[3, 5, 5]} intensity={2.2} />
        <directionalLight position={[-3, 2, -3]} intensity={1} />

        <Suspense fallback={null}>
          <RobotModel />
        </Suspense>
      </Canvas>
    </div>
  )
}

useGLTF.preload("/models/recruitai-robot/blocky_08_robot.glb")