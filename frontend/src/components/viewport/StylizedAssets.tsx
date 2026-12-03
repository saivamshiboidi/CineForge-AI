'use client';

import React from 'react';
import * as THREE from 'three';

export type CatalogAssetId =
  | 'cyber_detective'
  | 'fantasy_warrior'
  | 'sci_fi_robot'
  | 'mystic_traveler'
  | 'hover_car'
  | 'cyber_drone'
  | 'ancient_portal'
  | 'treasure_relic'
  | 'cyber_street'
  | 'ancient_temple'
  | 'pine_forest'
  | 'neon_arena';

export interface CatalogAssetMeta {
  id: CatalogAssetId;
  label: string;
  category: 'character' | 'prop' | 'environment';
  defaultColor: string;
  defaultY: number;
}

export const ASSET_CATALOG: CatalogAssetMeta[] = [
  // Characters
  { id: 'cyber_detective', label: 'Cyber Detective', category: 'character', defaultColor: '#38bdf8', defaultY: 0 },
  { id: 'fantasy_warrior', label: 'Fantasy Warrior', category: 'character', defaultColor: '#f59e0b', defaultY: 0 },
  { id: 'sci_fi_robot', label: 'Sci-Fi Robot', category: 'character', defaultColor: '#22d3ee', defaultY: 0 },
  { id: 'mystic_traveler', label: 'Mystic Traveler', category: 'character', defaultColor: '#a855f7', defaultY: 0 },
  // Props & Vehicles
  { id: 'hover_car', label: 'Hover Car', category: 'prop', defaultColor: '#ec4899', defaultY: 0.7 },
  { id: 'cyber_drone', label: 'Cyber Drone', category: 'prop', defaultColor: '#ef4444', defaultY: 2.2 },
  { id: 'ancient_portal', label: 'Ancient Portal', category: 'prop', defaultColor: '#38bdf8', defaultY: 0 },
  { id: 'treasure_relic', label: 'Arcane Relic', category: 'prop', defaultColor: '#fbbf24', defaultY: 0 },
  // Environments
  { id: 'cyber_street', label: 'Cyberpunk Street', category: 'environment', defaultColor: '#38bdf8', defaultY: 0 },
  { id: 'ancient_temple', label: 'Ancient Temple', category: 'environment', defaultColor: '#d97706', defaultY: 0 },
  { id: 'pine_forest', label: 'Mystic Forest', category: 'environment', defaultColor: '#10b981', defaultY: 0 },
  { id: 'neon_arena', label: 'Neon Arena', category: 'environment', defaultColor: '#6366f1', defaultY: 0 },
];

interface Props {
  assetId: string;
  accentColor: string;
  metalness: number;
  roughness: number;
}

export default function StylizedAsset({ assetId, accentColor, metalness, roughness }: Props) {
  switch (assetId as CatalogAssetId) {
    case 'cyber_detective':
      return (
        <group>
          {/* Legs */}
          <mesh position={[-0.18, 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.1, 0.09, 0.9, 14]} />
            <meshStandardMaterial color="#1e293b" roughness={0.7} />
          </mesh>
          <mesh position={[0.18, 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.1, 0.09, 0.9, 14]} />
            <meshStandardMaterial color="#1e293b" roughness={0.7} />
          </mesh>
          {/* Trench Coat Torso */}
          <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.42, 1.05, 16]} />
            <meshStandardMaterial color="#334155" roughness={0.65} metalness={0.15} />
          </mesh>
          {/* Coat Collar */}
          <mesh position={[0, 1.68, -0.04]} castShadow>
            <cylinderGeometry args={[0.26, 0.24, 0.16, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
          {/* Arms */}
          <mesh position={[-0.38, 1.28, 0.05]} rotation={[0.15, 0, 0.18]} castShadow>
            <capsuleGeometry args={[0.09, 0.55, 8, 12]} />
            <meshStandardMaterial color="#334155" roughness={0.65} />
          </mesh>
          <mesh position={[0.38, 1.28, 0.05]} rotation={[0.15, 0, -0.18]} castShadow>
            <capsuleGeometry args={[0.09, 0.55, 8, 12]} />
            <meshStandardMaterial color="#334155" roughness={0.65} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 1.92, 0]} castShadow>
            <sphereGeometry args={[0.22, 20, 20]} />
            <meshStandardMaterial color="#e2c2a8" roughness={0.6} />
          </mesh>
          {/* Glowing Cyber Visor */}
          <mesh position={[0, 1.94, 0.17]}>
            <boxGeometry args={[0.3, 0.08, 0.1]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.0} />
          </mesh>
          {/* Fedora Hat */}
          <mesh position={[0, 2.12, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.04, 24]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.24, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.23, 0.22, 20]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} />
          </mesh>
        </group>
      );

    case 'fantasy_warrior':
      return (
        <group>
          {/* Armored Legs */}
          <mesh position={[-0.2, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.11, 0.96, 14]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0.2, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.11, 0.96, 14]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Breastplate */}
          <mesh position={[0, 1.28, 0]} castShadow>
            <boxGeometry args={[0.62, 0.78, 0.38]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Shoulder Pauldrons */}
          <mesh position={[-0.44, 1.56, 0]} castShadow>
            <sphereGeometry args={[0.2, 16, 16]} />
            <meshStandardMaterial color={accentColor} metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0.44, 1.56, 0]} castShadow>
            <sphereGeometry args={[0.2, 16, 16]} />
            <meshStandardMaterial color={accentColor} metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Helmet & Crest */}
          <mesh position={[0, 1.94, 0]} castShadow>
            <sphereGeometry args={[0.24, 20, 20]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 2.2, -0.02]} castShadow>
            <boxGeometry args={[0.07, 0.28, 0.36]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.6} />
          </mesh>
          {/* Glowing Energy Sword */}
          <mesh position={[0.56, 1.35, 0.42]} rotation={[0.5, 0, -0.15]} castShadow>
            <boxGeometry args={[0.08, 1.45, 0.04]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.8} />
          </mesh>
          {/* Shield */}
          <mesh position={[-0.52, 1.2, 0.22]} rotation={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.07, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      );

    case 'sci_fi_robot':
      return (
        <group>
          {/* Legs */}
          <mesh position={[-0.2, 0.45, 0]} castShadow>
            <boxGeometry args={[0.16, 0.9, 0.18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0.2, 0.45, 0]} castShadow>
            <boxGeometry args={[0.16, 0.9, 0.18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Chassis */}
          <mesh position={[0, 1.25, 0]} castShadow>
            <boxGeometry args={[0.64, 0.72, 0.42]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.22} />
          </mesh>
          {/* Chest Core */}
          <mesh position={[0, 1.3, 0.22]}>
            <cylinderGeometry args={[0.12, 0.12, 0.05, 24]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.5} />
          </mesh>
          {/* Arms */}
          <mesh position={[-0.44, 1.2, 0]} castShadow>
            <boxGeometry args={[0.14, 0.68, 0.14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.44, 1.2, 0]} castShadow>
            <boxGeometry args={[0.14, 0.68, 0.14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Head & Eye */}
          <mesh position={[0, 1.88, 0]} castShadow>
            <boxGeometry args={[0.42, 0.34, 0.36]} />
            <meshStandardMaterial color="#f1f5f9" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, 1.88, 0.19]}>
            <boxGeometry args={[0.28, 0.09, 0.04]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.5} />
          </mesh>
          {/* Antenna */}
          <mesh position={[0.14, 2.18, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.28, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.9} />
          </mesh>
        </group>
      );

    case 'mystic_traveler':
      return (
        <group>
          {/* Flowing Cloak */}
          <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
            <coneGeometry args={[0.55, 1.9, 20]} />
            <meshStandardMaterial color="#312e81" roughness={0.8} />
          </mesh>
          {/* Hood */}
          <mesh position={[0, 1.92, 0]} castShadow>
            <sphereGeometry args={[0.26, 20, 20]} />
            <meshStandardMaterial color="#1e1b4b" roughness={0.85} />
          </mesh>
          {/* Glowing Eyes */}
          <mesh position={[-0.08, 1.92, 0.22]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={3} />
          </mesh>
          <mesh position={[0.08, 1.92, 0.22]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={3} />
          </mesh>
          {/* Arcane Staff */}
          <mesh position={[0.55, 1.15, 0.2]} rotation={[0.1, 0, -0.08]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 2.3, 12]} />
            <meshStandardMaterial color="#78350f" roughness={0.8} />
          </mesh>
          <mesh position={[0.64, 2.35, 0.3]}>
            <octahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.6} />
          </mesh>
        </group>
      );

    case 'hover_car':
      return (
        <group>
          {/* Lower Chassis */}
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.42, 4.1]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.22} />
          </mesh>
          {/* Glass Canopy */}
          <mesh position={[0, 0.62, -0.15]} castShadow>
            <boxGeometry args={[1.45, 0.38, 2.0]} />
            <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
          </mesh>
          {/* Neon Headlight Bar */}
          <mesh position={[0, 0.28, 2.06]}>
            <boxGeometry args={[1.65, 0.1, 0.06]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={3.0} />
          </mesh>
          {/* Neon Taillight Bar */}
          <mesh position={[0, 0.3, -2.06]}>
            <boxGeometry args={[1.7, 0.12, 0.06]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={3.0} />
          </mesh>
          {/* 4 Hover Thruster Pods */}
          {[
            [-0.95, 0.08, 1.3],
            [0.95, 0.08, 1.3],
            [-0.95, 0.08, -1.3],
            [0.95, 0.08, -1.3],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.26, 0.26, 0.3, 16]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.6} />
            </mesh>
          ))}
        </group>
      );

    case 'cyber_drone':
      return (
        <group>
          <mesh castShadow>
            <sphereGeometry args={[0.42, 24, 24]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Glowing Scanner Eye */}
          <mesh position={[0, 0, 0.38]}>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={3.0} />
          </mesh>
          {/* 4 Rotor Arms & Rings */}
          {[
            [-0.75, 0.15, 0.75],
            [0.75, 0.15, 0.75],
            [-0.75, 0.15, -0.75],
            [0.75, 0.15, -0.75],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.3, 0.04, 12, 24]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.2} />
            </mesh>
          ))}
        </group>
      );

    case 'ancient_portal':
      return (
        <group>
          {/* Stone Pedestal */}
          <mesh position={[0, 0.18, 0]} receiveShadow castShadow>
            <boxGeometry args={[4.4, 0.36, 1.4]} />
            <meshStandardMaterial color="#334155" roughness={0.85} />
          </mesh>
          {/* Outer Stone Arch */}
          <mesh position={[0, 2.3, 0]} castShadow>
            <torusGeometry args={[2.0, 0.32, 16, 36]} />
            <meshStandardMaterial color="#475569" roughness={0.8} metalness={0.2} />
          </mesh>
          {/* Glowing Energy Vortex */}
          <mesh position={[0, 2.3, 0]}>
            <circleGeometry args={[1.72, 36]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={2.2}
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      );

    case 'treasure_relic':
      return (
        <group>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.55, 0.75, 0.9, 8]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
          </mesh>
          <mesh position={[0, 1.55, 0]} castShadow>
            <octahedronGeometry args={[0.45, 0]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.2} metalness={0.9} roughness={0.1} />
          </mesh>
          <mesh position={[0, 1.55, 0]} rotation={[0.5, 0.4, 0]}>
            <torusGeometry args={[0.72, 0.04, 12, 32]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.95} roughness={0.15} />
          </mesh>
        </group>
      );

    case 'cyber_street':
      return (
        <group>
          {/* Wet Reflective Asphalt Road */}
          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[18, 28]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.18} />
          </mesh>
          {/* Center Neon Road Line */}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, 26]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.2} />
          </mesh>
          {/* Flanking Cyberpunk Buildings + Neon Signs */}
          {[-6.5, 6.5].map((xSide, idx) =>
            [-8, -2, 4].map((zPos, j) => (
              <group key={`${idx}_${j}`} position={[xSide, 0, zPos]}>
                <mesh position={[0, 4.5 + j * 1.2, 0]} castShadow receiveShadow>
                  <boxGeometry args={[4.2, 9 + j * 2.4, 4.5]} />
                  <meshStandardMaterial color="#111827" metalness={0.4} roughness={0.5} />
                </mesh>
                <mesh position={[xSide < 0 ? 2.15 : -2.15, 3.8, 0]}>
                  <boxGeometry args={[0.12, 1.6, 2.8]} />
                  <meshStandardMaterial
                    color={(idx + j) % 2 === 0 ? accentColor : '#ec4899'}
                    emissive={(idx + j) % 2 === 0 ? accentColor : '#ec4899'}
                    emissiveIntensity={2.4}
                  />
                </mesh>
              </group>
            ))
          )}
        </group>
      );

    case 'ancient_temple':
      return (
        <group>
          {/* Stepped Stone Courtyard */}
          <mesh position={[0, 0.15, 0]} receiveShadow>
            <boxGeometry args={[16, 0.3, 16]} />
            <meshStandardMaterial color="#44403c" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.45, -2]} receiveShadow castShadow>
            <boxGeometry args={[8, 0.4, 6]} />
            <meshStandardMaterial color="#57534e" roughness={0.85} />
          </mesh>
          {/* 4 Temple Pillars + Glowing Braziers */}
          {[
            [-3.5, -4.5],
            [3.5, -4.5],
            [-3.5, 0.5],
            [3.5, 0.5],
          ].map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, 2.8, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.42, 0.48, 5.2, 12]} />
                <meshStandardMaterial color="#78716c" roughness={0.85} />
              </mesh>
              <mesh position={[0, 5.55, 0]}>
                <sphereGeometry args={[0.32, 12, 12]} />
                <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.5} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'pine_forest':
      return (
        <group>
          <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[14, 32]} />
            <meshStandardMaterial color="#14532d" roughness={0.95} />
          </mesh>
          {[
            [-5, -4, 1.2],
            [-3, -6, 1.5],
            [4, -5, 1.3],
            [6, -2, 1.1],
            [-6, 2, 1.4],
            [5, 4, 1.2],
            [0, -7.5, 1.7],
          ].map(([x, z, s], i) => (
            <group key={i} position={[x, 0, z]} scale={[s, s, s]}>
              <mesh position={[0, 0.7, 0]} castShadow>
                <cylinderGeometry args={[0.2, 0.28, 1.4, 8]} />
                <meshStandardMaterial color="#78350f" roughness={0.9} />
              </mesh>
              <mesh position={[0, 2.1, 0]} castShadow>
                <coneGeometry args={[1.25, 2.2, 8]} />
                <meshStandardMaterial color={accentColor} roughness={0.85} />
              </mesh>
              <mesh position={[0, 3.3, 0]} castShadow>
                <coneGeometry args={[0.9, 1.8, 8]} />
                <meshStandardMaterial color="#059669" roughness={0.85} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'neon_arena':
    default:
      return (
        <group>
          <mesh position={[0, 0.1, 0]} receiveShadow>
            <cylinderGeometry args={[7.5, 8.2, 0.2, 36]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[6.9, 7.25, 48]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.5} side={THREE.DoubleSide} />
          </mesh>
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a, i) => (
            <mesh key={i} position={[Math.cos(a) * 7.2, 2.2, Math.sin(a) * 7.2]} castShadow>
              <boxGeometry args={[0.45, 4.2, 0.45]} />
              <meshStandardMaterial color="#1e293b" metalness={metalness} roughness={roughness} />
            </mesh>
          ))}
        </group>
      );
  }
}
