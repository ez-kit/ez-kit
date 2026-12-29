'use client'

/* Adapted from reactbits.dev/backgrounds/silk — WebGL shader via @react-three/fiber */
/* eslint-disable react/no-unknown-property */

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, ShaderMaterial, type Mesh } from 'three'

import type { RefObject } from 'react'

type SilkProps = {
	speed?: number
	scale?: number
	color?: string | undefined
	noiseIntensity?: number
	rotation?: number
	className?: string
}

type SilkUniforms = {
	uSpeed: { value: number }
	uScale: { value: number }
	uNoiseIntensity: { value: number }
	uColor: { value: Color }
	uRotation: { value: number }
	uTime: { value: number }
}

const vertexShader = `
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vPosition = position;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const fragmentShader = `
varying vec2 vUv;
varying vec3 vPosition;

uniform float uTime;
uniform vec3  uColor;
uniform float uSpeed;
uniform float uScale;
uniform float uRotation;
uniform float uNoiseIntensity;

const float e = 2.71828182845904523536;

float noise(vec2 texCoord) {
  float G = e;
  vec2  r = (G * sin(G * texCoord));
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  mat2  rot = mat2(c, -s, s, c);
  return rot * uv;
}

void main() {
  float rnd        = noise(gl_FragCoord.xy);
  vec2  uv         = rotateUvs(vUv * uScale, uRotation);
  vec2  tex        = uv * uScale;
  float tOffset    = uSpeed * uTime;

  tex.y += 0.03 * sin(8.0 * tex.x - tOffset);

  float pattern = 0.6 +
                  0.4 * sin(5.0 * (tex.x + tex.y +
                                   cos(3.0 * tex.x + 5.0 * tex.y) +
                                   0.02 * tOffset) +
                           sin(20.0 * (tex.x + tex.y - 0.1 * tOffset)));

  vec4 col = vec4(uColor, 1.0) * vec4(pattern) - rnd / 15.0 * uNoiseIntensity;
  col.a = 1.0;
  gl_FragColor = col;
}
`

type SilkPlaneProps = {
	uniforms: SilkUniforms
	meshRef: RefObject<Mesh | null>
	color?: string | undefined
}

function SilkPlane({ uniforms, meshRef, color }: SilkPlaneProps) {
	const { viewport } = useThree()

	useLayoutEffect(() => {
		const mesh = meshRef.current
		if (!mesh) return
		mesh.scale.set(viewport.width, viewport.height, 1)
		const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
		if (!(material instanceof ShaderMaterial)) return
		const colorUniform = material.uniforms.uColor
		if (!colorUniform) return
		const resolvedColor = color ?? getComputedStyle(document.documentElement).getPropertyValue('--silk-color').trim()
		colorUniform.value = new Color(...hexToNormalizedRGB(resolvedColor))
	}, [color, meshRef, viewport])

	useFrame((_, delta) => {
		const mesh = meshRef.current
		if (!mesh) return
		const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
		if (!(mat instanceof ShaderMaterial)) return
		const uTime = mat.uniforms.uTime
		if (!uTime || typeof uTime.value !== 'number') return
		uTime.value += 0.1 * delta
	})

	return (
		<mesh ref={meshRef}>
			<planeGeometry args={[1, 1, 1, 1]} />
			<shaderMaterial
				uniforms={uniforms}
				vertexShader={vertexShader}
				fragmentShader={fragmentShader}
			/>
		</mesh>
	)
}

function hexToNormalizedRGB(hex: string): [number, number, number] {
	const clean = hex.replace('#', '')
	return [
		parseInt(clean.slice(0, 2), 16) / 255,
		parseInt(clean.slice(2, 4), 16) / 255,
		parseInt(clean.slice(4, 6), 16) / 255,
	]
}

export function Silk({ speed = 5, scale = 1, color, noiseIntensity = 1.5, rotation = 0, className }: SilkProps) {
	const meshRef = useRef<Mesh>(null)

	const uniforms = useMemo<SilkUniforms>(
		() => ({
			uSpeed: { value: speed },
			uScale: { value: scale },
			uNoiseIntensity: { value: noiseIntensity },
			uColor: { value: new Color() },
			uRotation: { value: rotation },
			uTime: { value: 0 },
		}),
		[speed, scale, noiseIntensity, rotation],
	)

	return (
		<div className={className}>
			<Canvas
				dpr={[1, 2]}
				frameloop='always'
			>
				<SilkPlane
					meshRef={meshRef}
					uniforms={uniforms}
					color={color}
				/>
			</Canvas>
		</div>
	)
}
