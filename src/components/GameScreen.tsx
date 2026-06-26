import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Billboard, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { Heart } from 'lucide-react';

const Ground = () => {
  const texture = useTexture('https://res.cloudinary.com/dlrlpibmv/image/upload/v1782440213/ground_cn8d0n.png');
  useEffect(() => {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(20, 20); // Small tiling
    texture.needsUpdate = true;
  }, [texture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[50, 50]} />
      <meshStandardMaterial map={texture} />
    </mesh>
  );
};

const Grass = ({ x, z, texture, playerPositionRef }: any) => {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const playerPos = playerPositionRef.current;
    const dx = x - playerPos.x;
    const dz = z - playerPos.z;
    const distSq = dx * dx + dz * dz;
    
    const targetScaleY = distSq < 2.0 ? 0.2 : 1.0;
    groupRef.current.scale.y = THREE.MathUtils.lerp(groupRef.current.scale.y, targetScaleY, delta * 15);
  });

  return (
    <group ref={groupRef} position={[x, 0, z]}>
      <Billboard follow lockX={false} lockY={false} lockZ={false} position={[0, 0.64, 0]}>
        <mesh>
          <planeGeometry args={[1.28, 1.28]} />
          <meshStandardMaterial map={texture} transparent alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </Billboard>
    </group>
  );
};

const GrassManager = ({ playerPositionRef }: any) => {
  const [grasses] = useState(() => {
    return Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 40,
      z: (Math.random() - 0.5) * 40,
    }));
  });

  const texture = useTexture('https://res.cloudinary.com/dlrlpibmv/image/upload/v1782440212/grass_2_ucso71.png');
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
  }, [texture]);

  return (
    <>
      {grasses.map((g) => (
        <Grass key={g.id} x={g.x} z={g.z} texture={texture} playerPositionRef={playerPositionRef} />
      ))}
    </>
  );
};

const Item = ({ x, z, texture, playerPositionRef, onCollect, isPaused, isGameOver }: any) => {
  const groupRef = useRef<THREE.Group>(null);
  const yRef = useRef(10);
  const collected = useRef(false);

  useFrame((_, delta) => {
    if (isPaused || isGameOver || collected.current) return;

    if (yRef.current > 0.5) {
      yRef.current -= delta * 5;
      if (yRef.current < 0.5) yRef.current = 0.5;
      if (groupRef.current) groupRef.current.position.y = yRef.current;
    }

    const playerPos = playerPositionRef.current;
    const dx = x - playerPos.x;
    const dz = z - playerPos.z;
    if (dx * dx + dz * dz < 2.25 && yRef.current < 2) {
      collected.current = true;
      onCollect();
    }
  });

  return (
    <group ref={groupRef} position={[x, 10, z]}>
      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <mesh>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial map={texture} transparent alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </Billboard>
    </group>
  );
};

const ItemManager = ({ playerPositionRef, setHealth, isPaused, isGameOver }: any) => {
  const [items, setItems] = useState<{ id: number; x: number; z: number }[]>([]);

  useEffect(() => {
    if (isPaused || isGameOver) return;
    const interval = setInterval(() => {
      setItems((prev) => [
        ...prev,
        {
          id: Date.now(),
          x: (Math.random() - 0.5) * 40,
          z: (Math.random() - 0.5) * 40,
        },
      ]);
    }, 3000);
    return () => clearInterval(interval);
  }, [isPaused, isGameOver]);

  const texture = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/item_a371ol.png');
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
  }, [texture]);

  const handleCollect = (id: number) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setHealth((h: number) => Math.min(5, h + 1));
  };

  return (
    <>
      {items.map((item) => (
        <Item
          key={item.id}
          x={item.x}
          z={item.z}
          texture={texture}
          playerPositionRef={playerPositionRef}
          isPaused={isPaused}
          isGameOver={isGameOver}
          onCollect={() => handleCollect(item.id)}
        />
      ))}
    </>
  );
};

const Enemy = ({ id, initialX, initialZ, baseTexture, playerPositionRef, playerAnimStateRef, playerDirectionRef, onDamagePlayer, onDie, isPaused, isGameOver }: any) => {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  
  const texture = useMemo(() => {
    const t = baseTexture.clone();
    t.repeat.set(0.25, 0.5);
    t.needsUpdate = true;
    return t;
  }, [baseTexture]);

  const pos = useRef(new THREE.Vector3(initialX, 1.28, initialZ));
  const hp = useRef(2);
  const state = useRef('chase'); // chase, hurt, dying
  const knockbackVelocity = useRef(new THREE.Vector3());
  const animFrame = useRef(0);
  const lastFrameTime = useRef(0);
  const attackTimer = useRef(0);
  const hurtTimer = useRef(0);
  const flashTimer = useRef(0);
  const isDead = useRef(false);

  useFrame((sceneState, delta) => {
    if (isPaused || isGameOver || isDead.current) return;
    const t = sceneState.clock.getElapsedTime();
    const pPos = playerPositionRef.current;
    
    // Hit detection by player
    if (playerAnimStateRef.current === 'attack' && state.current === 'chase' && hurtTimer.current <= 0) {
      const toEnemy = pos.current.clone().sub(pPos);
      toEnemy.y = 0;
      const dist = toEnemy.length();
      if (dist < 3.0) { // attack range
        toEnemy.normalize();
        const dot = toEnemy.dot(playerDirectionRef.current);
        if (dot > 0.5) { // facing enemy
          hp.current -= 1;
          if (hp.current <= 0) {
            state.current = 'dying';
            flashTimer.current = t; 
          } else {
            state.current = 'hurt';
            hurtTimer.current = 0.5; 
            knockbackVelocity.current.copy(toEnemy).multiplyScalar(15); 
          }
        }
      }
    }

    if (state.current === 'dying') {
      if (materialRef.current) {
        const isWhite = Math.floor(t * 30) % 2 === 0;
        materialRef.current.color.setHex(isWhite ? 0xffffff : 0x555555);
        const elapsed = t - flashTimer.current;
        materialRef.current.opacity = Math.max(0, 1 - elapsed);
      }
      if (t - flashTimer.current > 1.0) { 
        isDead.current = true;
        onDie(id);
      }
      return;
    }

    if (state.current === 'hurt') {
      hurtTimer.current -= delta;
      pos.current.add(knockbackVelocity.current.clone().multiplyScalar(delta));
      knockbackVelocity.current.lerp(new THREE.Vector3(), 10 * delta); // damping
      
      if (hurtTimer.current <= 0) {
        state.current = 'chase';
        if (materialRef.current) materialRef.current.color.setHex(0xffffff);
      } else {
        if (materialRef.current) {
          const isRed = Math.floor(t * 20) % 2 === 0;
          materialRef.current.color.setHex(isRed ? 0xff0000 : 0xffffff);
        }
      }
    } else if (state.current === 'chase') {
      const toPlayer = pPos.clone().sub(pos.current);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      
      if (dist > 1.5) {
        toPlayer.normalize();
        pos.current.add(toPlayer.multiplyScalar(delta * 3)); // move to player
        
        if (toPlayer.x > 0) texture.repeat.set(-0.25, 0.5); 
        else texture.repeat.set(0.25, 0.5); 
        
        if (t - lastFrameTime.current > 0.15) {
           animFrame.current = (animFrame.current + 1) % 4;
           lastFrameTime.current = t;
        }
        texture.offset.y = 0.0; // walk row
        if (materialRef.current) materialRef.current.color.setHex(0xffffff);
      } else {
        // Attack player
        texture.offset.y = 0.5; // idle row
        attackTimer.current -= delta;
        if (attackTimer.current <= 0) {
          attackTimer.current = 1.5;
          onDamagePlayer();
        }
        
        if (materialRef.current) {
           const isRed = Math.sin(t * 15) > 0;
           materialRef.current.color.setHex(isRed ? 0xff0000 : 0xffffff);
        }
      }
    }

    // Update UVs for X
    let frameX = animFrame.current;
    if (texture.repeat.x < 0) {
       texture.offset.x = (frameX + 1) * 0.25;
    } else {
       texture.offset.x = frameX * 0.25;
    }

    if (groupRef.current) {
      groupRef.current.position.copy(pos.current);
    }
  });

  return (
    <group ref={groupRef} position={[initialX, 1.28, initialZ]}>
      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <mesh>
          <planeGeometry args={[2.56, 2.56]} />
          <meshStandardMaterial ref={materialRef} map={texture} transparent alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </Billboard>
    </group>
  );
};

const EnemyManager = ({ playerPositionRef, playerAnimStateRef, playerDirectionRef, setHealth, isPaused, isGameOver, onEnemyKilled, bossActive }: any) => {
  const [enemies, setEnemies] = useState<{ id: number; x: number; z: number }[]>([]);

  useEffect(() => {
    if (isPaused || isGameOver || bossActive) return;
    
    let timeout: ReturnType<typeof setTimeout>;
    
    const spawnEnemy = () => {
      setEnemies((prev) => {
        if (prev.length > 5) return prev;
        const pPos = playerPositionRef.current;
        const angle = Math.random() * Math.PI * 2;
        const radius = 15 + Math.random() * 5;
        const nx = pPos.x + Math.cos(angle) * radius;
        const nz = pPos.z + Math.sin(angle) * radius;

        return [...prev, { id: Date.now(), x: nx, z: nz }];
      });
      const nextTime = 1000 + Math.random() * 2000;
      timeout = setTimeout(spawnEnemy, nextTime);
    };
    
    timeout = setTimeout(spawnEnemy, 1000);
    return () => clearTimeout(timeout);
  }, [isPaused, isGameOver, bossActive, playerPositionRef]);

  const texture = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439979/enemy_mp1zhh.png');
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
  }, [texture]);

  return (
    <>
      {enemies.map((e) => (
        <Enemy
          key={e.id}
          id={e.id}
          initialX={e.x}
          initialZ={e.z}
          baseTexture={texture}
          playerPositionRef={playerPositionRef}
          playerAnimStateRef={playerAnimStateRef}
          playerDirectionRef={playerDirectionRef}
          onDamagePlayer={() => setHealth((h: number) => Math.max(0, h - 1))}
          onDie={(id: number) => {
            setEnemies((prev) => prev.filter((en) => en.id !== id));
            onEnemyKilled();
          }}
          isPaused={isPaused}
          isGameOver={isGameOver}
        />
      ))}
    </>
  );
};

const WarpDoor = ({ position, playerPositionRef, onEnter }: any) => {
  const groupRef = useRef<THREE.Group>(null);
  const tRef = useRef(0);
  
  useFrame((_, delta) => {
    tRef.current += delta;
    if (groupRef.current) {
      groupRef.current.position.y = 1.28 + Math.sin(tRef.current * 2) * 0.2;
    }
    const playerPos = playerPositionRef.current;
    const dx = position[0] - playerPos.x;
    const dz = position[2] - playerPos.z;
    if (dx * dx + dz * dz < 4.0) {
      onEnter();
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <mesh>
          <planeGeometry args={[2.5, 5]} />
          <meshStandardMaterial color={0xf4e285} emissive={0xf4e285} emissiveIntensity={1} transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      </Billboard>
    </group>
  );
};

const Fireball = ({ targetX, targetZ, onHit, isPaused, isGameOver }: any) => {
  const groupRef = useRef<THREE.Group>(null);
  const pos = useRef(new THREE.Vector3(targetX, 20, targetZ));
  const active = useRef(true);

  useFrame((_, delta) => {
    if (isPaused || isGameOver || !active.current) return;
    
    pos.current.y -= delta * 15;
    if (pos.current.y <= 0) {
      pos.current.y = 0;
      active.current = false;
      onHit(targetX, targetZ);
    }
    
    if (groupRef.current) {
      groupRef.current.position.copy(pos.current);
    }
  });

  return (
    <group ref={groupRef} position={[targetX, 20, targetZ]}>
      <mesh>
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshStandardMaterial color={0xff0000} emissive={0xff5500} emissiveIntensity={2} />
      </mesh>
      {/* Target indicator on ground */}
      <mesh position={[0, -pos.current.y + 0.1, 0]} rotation={[-Math.PI/2, 0, 0]}>
        <circleGeometry args={[1.5, 32]} />
        <meshBasicMaterial color={0xff0000} transparent opacity={0.5} />
      </mesh>
    </group>
  );
};

const Boss = ({ playerPositionRef, playerAnimStateRef, playerDirectionRef, onDamagePlayer, onDie, isPaused, isGameOver }: any) => {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  
  const baseTexture = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/boss_pblkge.png');
  const texture = useMemo(() => {
    const t = baseTexture.clone();
    t.repeat.set(0.5, 0.5);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }, [baseTexture]);

  const pos = useRef(new THREE.Vector3(0, 3, -15));
  const hp = useRef(15);
  const state = useRef('idle'); // idle, dash, prep, attack, dying
  const timer = useRef(0);
  const animFrame = useRef(0);
  const lastFrameTime = useRef(0);
  const targetPos = useRef(new THREE.Vector3());
  const [fireballs, setFireballs] = useState<{ id: number; x: number; z: number }[]>([]);
  const isDead = useRef(false);

  useFrame((sceneState, delta) => {
    if (isPaused || isGameOver || isDead.current) return;
    const t = sceneState.clock.getElapsedTime();
    const pPos = playerPositionRef.current;
    
    // Hit detection by player
    if (playerAnimStateRef.current === 'attack' && hp.current > 0) {
      const toBoss = pos.current.clone().sub(pPos);
      toBoss.y = 0;
      const dist = toBoss.length();
      if (dist < 4.0) {
        toBoss.normalize();
        const dot = toBoss.dot(playerDirectionRef.current);
        if (dot > 0.5) {
          hp.current -= 1 * delta * 5; // simplified hit
          if (hp.current <= 0) {
            state.current = 'dying';
            timer.current = t; 
          }
          if (materialRef.current) materialRef.current.color.setHex(0xffaaaa);
        }
      } else {
        if (materialRef.current && state.current !== 'dying') materialRef.current.color.setHex(0xffffff);
      }
    }

    if (state.current === 'dying') {
      if (materialRef.current) {
        const elapsed = t - timer.current;
        materialRef.current.color.setHex(0xffffff);
        materialRef.current.opacity = Math.max(0, 1 - elapsed / 2);
      }
      if (t - timer.current > 2.0) { 
        isDead.current = true;
        onDie(pos.current.clone());
      }
      return;
    }

    // State machine
    timer.current -= delta;
    if (timer.current <= 0) {
      if (state.current === 'idle' || state.current === 'attack') {
        // Decide next action: 50% dash, 50% prep attack
        if (Math.random() > 0.5) {
          state.current = 'dash';
          timer.current = 1.0;
          const angle = Math.random() * Math.PI * 2;
          const radius = 5 + Math.random() * 10;
          targetPos.current.set(pPos.x + Math.cos(angle) * radius, 3, pPos.z + Math.sin(angle) * radius);
        } else {
          state.current = 'prep';
          timer.current = 1.5;
        }
      } else if (state.current === 'dash') {
        state.current = 'idle';
        timer.current = 1.0;
      } else if (state.current === 'prep') {
        state.current = 'attack';
        timer.current = 2.0;
        // spawn fireballs
        for(let i=0; i<3; i++) {
          setTimeout(() => {
             if (isPaused || isGameOver || isDead.current) return;
             const p = playerPositionRef.current;
             setFireballs(prev => [...prev, { id: Date.now() + i, x: p.x + (Math.random()-0.5)*4, z: p.z + (Math.random()-0.5)*4 }]);
          }, i * 400);
        }
      }
    }

    // Execution of states
    if (state.current === 'dash') {
      pos.current.lerp(targetPos.current, 5 * delta);
    } else if (state.current === 'prep') {
      // Scale warning
      const scale = 1.0 + Math.sin(t * 15) * 0.2;
      if (groupRef.current) groupRef.current.scale.setScalar(scale);
    } else {
      if (groupRef.current) groupRef.current.scale.setScalar(1.0);
      // float
      pos.current.y = 3 + Math.sin(t * 3) * 0.5;
    }

    // Animation
    if (t - lastFrameTime.current > 0.2) {
       animFrame.current = (animFrame.current + 1) % 2;
       lastFrameTime.current = t;
    }
    
    texture.offset.y = state.current === 'prep' || state.current === 'attack' ? 0.0 : 0.5;
    
    // face player
    if (pPos.x > pos.current.x) {
       texture.repeat.x = -0.5;
       texture.offset.x = (animFrame.current + 1) * 0.5;
    } else {
       texture.repeat.x = 0.5;
       texture.offset.x = animFrame.current * 0.5;
    }

    if (groupRef.current) {
      groupRef.current.position.copy(pos.current);
    }
  });

  const handleFireballHit = (fx: number, fz: number) => {
    setFireballs(prev => prev.filter(f => Math.abs(f.x - fx) > 0.1 && Math.abs(f.z - fz) > 0.1));
    const pPos = playerPositionRef.current;
    const dx = fx - pPos.x;
    const dz = fz - pPos.z;
    if (dx*dx + dz*dz < 2.5) {
       onDamagePlayer();
    }
  };

  return (
    <>
      <group ref={groupRef} position={[0, 3, -15]}>
        <Billboard follow lockX={false} lockY={false} lockZ={false}>
          <mesh>
            <planeGeometry args={[4.5, 4.5]} />
            <meshStandardMaterial ref={materialRef} map={texture} transparent alphaTest={0.5} side={THREE.DoubleSide} />
          </mesh>
        </Billboard>
      </group>
      {fireballs.map(f => (
        <Fireball key={f.id} targetX={f.x} targetZ={f.z} onHit={handleFireballHit} isPaused={isPaused} isGameOver={isGameOver} />
      ))}
    </>
  );
};

const Player = ({ positionRef, animStateRef, directionRef, isPaused, isGameOver }: { positionRef: React.MutableRefObject<THREE.Vector3>, animStateRef: React.MutableRefObject<string>, directionRef: React.MutableRefObject<THREE.Vector3>, isPaused: boolean, isGameOver: boolean }) => {
  const spriteTexture = useTexture('https://res.cloudinary.com/dlrlpibmv/image/upload/v1782440213/player_mask_dgbqrh.png');
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  
  // States: idle, walk, attack, dance
  const frameRef = useRef(0);
  
  // Animation timer
  const lastFrameTime = useRef(0);
  
  // Controls state
  const keys = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    // We only want nearest filter for pixel art usually, but let's just make it look right
    spriteTexture.magFilter = THREE.NearestFilter;
    spriteTexture.minFilter = THREE.NearestFilter;
    spriteTexture.wrapS = spriteTexture.wrapT = THREE.RepeatWrapping;
    spriteTexture.repeat.set(0.25, 0.25);
    spriteTexture.colorSpace = THREE.SRGBColorSpace;
    spriteTexture.needsUpdate = true;

    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [spriteTexture]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (isPaused || isGameOver) {
      lastFrameTime.current = t; // keep time synced so it doesn't jump
      return;
    }

    const currentKeys = keys.current;

    let nextAnimState = 'idle';
    let moveDir = new THREE.Vector3(0, 0, 0);
    const speed = 5;

    // Actions
    if (currentKeys['KeyP']) {
      nextAnimState = 'attack';
    } else if (currentKeys['KeyO']) {
      nextAnimState = 'dance';
    } else {
      // Movement
      if (currentKeys['KeyW'] || currentKeys['ArrowUp']) moveDir.z -= 1;
      if (currentKeys['KeyS'] || currentKeys['ArrowDown']) moveDir.z += 1;
      if (currentKeys['KeyA'] || currentKeys['ArrowLeft']) moveDir.x -= 1;
      if (currentKeys['KeyD'] || currentKeys['ArrowRight']) moveDir.x += 1;

      if (moveDir.lengthSq() > 0) {
        moveDir.normalize();
        directionRef.current.copy(moveDir);
        nextAnimState = 'walk';
        
        // Flip sprite if walking left
        if (moveDir.x < 0) {
           spriteTexture.repeat.set(-0.25, 0.25);
           spriteTexture.offset.x = (frameRef.current + 1) * 0.25; 
        } else if (moveDir.x > 0) {
           spriteTexture.repeat.set(0.25, 0.25);
           spriteTexture.offset.x = frameRef.current * 0.25;
        }
      }
    }

    if (nextAnimState !== animStateRef.current) {
      animStateRef.current = nextAnimState;
      frameRef.current = 0;
      lastFrameTime.current = t;
    }

    // Update position
    if (nextAnimState === 'walk') {
      const newPos = positionRef.current.clone().add(moveDir.multiplyScalar(speed * delta));
      // Clamp to ground boundaries (-25 to 25)
      newPos.x = Math.max(-24, Math.min(24, newPos.x));
      newPos.z = Math.max(-24, Math.min(24, newPos.z));
      positionRef.current.copy(newPos);
    }

    // Animation frame update (10 fps)
    if (t - lastFrameTime.current > 0.1) {
      const nextFrame = (frameRef.current + 1) % 4;
      frameRef.current = nextFrame;
      lastFrameTime.current = t;
      
      // Update UV
      let row = 0; // Top row
      if (nextAnimState === 'idle') row = 0; // y offset 0.75
      else if (nextAnimState === 'walk') row = 1; // y offset 0.5
      else if (nextAnimState === 'attack') row = 2; // y offset 0.25
      else if (nextAnimState === 'dance') row = 3; // y offset 0.0

      const yOffset = 0.75 - (row * 0.25);
      spriteTexture.offset.y = yOffset;
      
      // Handle X offset based on flip
      if (spriteTexture.repeat.x < 0) {
          spriteTexture.offset.x = (nextFrame + 1) * 0.25;
      } else {
          spriteTexture.offset.x = nextFrame * 0.25;
      }
    }

    if (groupRef.current) {
      groupRef.current.position.copy(positionRef.current);
      
      // Camera follows player smoothly
      const targetCamPos = positionRef.current.clone().add(new THREE.Vector3(0, 5, 10));
      state.camera.position.lerp(targetCamPos, 0.1);
      state.camera.lookAt(positionRef.current);
    }
  });

  return (
    <group ref={groupRef}>
      <Billboard
        follow={true}
        lockX={false}
        lockY={false}
        lockZ={false} 
      >
        <mesh>
          <planeGeometry args={[2.56, 2.56]} />
          <meshStandardMaterial 
            ref={materialRef}
            map={spriteTexture} 
            transparent={true} 
            alphaTest={0.5} 
            side={THREE.DoubleSide}
          />
        </mesh>
      </Billboard>
    </group>
  );
};

interface GameScreenProps {
  onBack: () => void;
  onEnding?: () => void;
}

export function GameScreen({ onBack, onEnding }: GameScreenProps) {
  const positionRef = useRef(new THREE.Vector3(0, 1.28, 0));
  const animStateRef = useRef('idle');
  const directionRef = useRef(new THREE.Vector3(1, 0, 0));
  const [health, setHealth] = useState(5);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [killCount, setKillCount] = useState(0);
  const [bossActive, setBossActive] = useState(false);
  const [warpPosition, setWarpPosition] = useState<number[] | null>(null);

  useEffect(() => {
    if (killCount >= 10 && !bossActive && !warpPosition) {
      setBossActive(true);
    }
  }, [killCount, bossActive, warpPosition]);

  useEffect(() => {
    if (health <= 0) {
      setIsGameOver(true);
    }
  }, [health]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && !isGameOver) {
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameOver]);

  return (
    <div className="w-full h-screen relative bg-[#1a1c18]">
      {/* UI Overlay */}
      <div className="absolute top-8 left-8 z-10 flex flex-col gap-4 pointer-events-none">
        <button
          onClick={onBack}
          className="px-6 py-2 bg-stone-900/80 border border-stone-700 text-stone-100 hover:text-[#f4e285] hover:border-[#f4e285] transition-all font-bold uppercase tracking-widest text-xs rounded-sm backdrop-blur-sm self-start pointer-events-auto"
        >
          กลับสู่เมนูหลัก
        </button>
        <div className="flex gap-1 pointer-events-auto">
          {[...Array(5)].map((_, i) => (
            <Heart key={i} className={`w-8 h-8 transition-all ${i < health ? 'fill-red-500 text-red-500 scale-100' : 'text-stone-700 scale-90'}`} />
          ))}
        </div>
        <div className="text-[#f4e285] font-bold uppercase tracking-widest text-lg bg-stone-900/80 border border-stone-700 px-4 py-2 rounded-sm self-start pointer-events-auto backdrop-blur-sm">
          Kills: {killCount} / 10
        </div>
        <button
          onClick={() => setHealth((h) => Math.max(0, h - 1))}
          className="px-4 py-1 bg-red-900/80 border border-red-700 text-red-100 text-[10px] uppercase font-bold tracking-widest rounded-sm self-start mt-2 hover:bg-red-800 pointer-events-auto"
        >
          [Test] Take Damage
        </button>
        <p className="text-stone-400 text-[10px] uppercase tracking-widest mt-1">Press ESC to Pause</p>
      </div>
      
      <div className="absolute top-8 right-8 z-10 flex flex-col gap-2 items-end pointer-events-none">
        <div className="bg-stone-900/80 border border-stone-700 p-4 rounded-sm backdrop-blur-sm pointer-events-auto">
           <h3 className="text-[#f4e285] font-bold uppercase tracking-widest text-xs mb-2">Controls</h3>
           <ul className="text-stone-300 text-[10px] uppercase tracking-widest space-y-1">
             <li>WASD / Arrows : เดิน</li>
             <li>P : โจมตี</li>
             <li>O : เต้น</li>
             <li>ESC : Pause</li>
           </ul>
        </div>
      </div>

      {isPaused && !isGameOver && (
        <div className="absolute inset-0 bg-black/60 z-20 flex flex-col items-center justify-center backdrop-blur-sm">
          <h2 className="text-4xl font-bold text-[#f4e285] tracking-widest uppercase mb-8">Paused</h2>
          <button
            onClick={() => setIsPaused(false)}
            className="px-8 py-4 bg-[#c44536] text-white rounded-sm font-bold uppercase tracking-widest text-xl hover:bg-red-500 transition-colors"
          >
            Resume
          </button>
        </div>
      )}

      {isGameOver && (
        <div className="absolute inset-0 bg-red-900/80 z-30 flex flex-col items-center justify-center backdrop-blur-md">
          <h2 className="text-6xl font-black text-white tracking-widest uppercase mb-4 drop-shadow-lg">Game Over</h2>
          <p className="text-red-200 mb-8 uppercase tracking-widest">You have lost all your health.</p>
          <button
            onClick={() => {
              setHealth(5);
              setKillCount(0);
              setBossActive(false);
              setWarpPosition(null);
              positionRef.current.set(0, 1.28, 0);
              setIsGameOver(false);
            }}
            className="px-8 py-4 bg-[#f4e285] text-stone-900 rounded-sm font-bold uppercase tracking-widest text-xl hover:bg-yellow-300 transition-colors mb-4"
          >
            Play Again
          </button>
          <button
            onClick={onBack}
            className="px-8 py-4 border border-white text-white rounded-sm font-bold uppercase tracking-widest text-xl hover:bg-white/20 transition-colors"
          >
            Main Menu
          </button>
        </div>
      )}

      <Canvas shadows camera={{ position: [0, 5, 10], fov: 45 }}>
        <color attach="background" args={['#87CEEB']} />
        <ambientLight intensity={0.6} />
        <directionalLight 
          position={[10, 20, 10]} 
          intensity={1} 
          castShadow 
          shadow-mapSize={[1024, 1024]}
        />
        <React.Suspense fallback={null}>
          <Ground />
          <GrassManager playerPositionRef={positionRef} />
          <ItemManager playerPositionRef={positionRef} setHealth={setHealth} isPaused={isPaused} isGameOver={isGameOver} />
          <EnemyManager playerPositionRef={positionRef} playerAnimStateRef={animStateRef} playerDirectionRef={directionRef} setHealth={setHealth} isPaused={isPaused} isGameOver={isGameOver} onEnemyKilled={() => setKillCount(c => c + 1)} bossActive={bossActive} />
          {bossActive && (
             <Boss 
                playerPositionRef={positionRef} 
                playerAnimStateRef={animStateRef} 
                playerDirectionRef={directionRef} 
                onDamagePlayer={() => setHealth((h: number) => Math.max(0, h - 1))}
                onDie={(pos: THREE.Vector3) => {
                   setBossActive(false);
                   setWarpPosition([pos.x, 1.28, pos.z]);
                }}
                isPaused={isPaused} 
                isGameOver={isGameOver} 
             />
          )}
          {warpPosition && (
             <WarpDoor position={warpPosition} playerPositionRef={positionRef} onEnter={() => { if (onEnding) onEnding(); }} />
          )}
          <Player positionRef={positionRef} animStateRef={animStateRef} directionRef={directionRef} isPaused={isPaused} isGameOver={isGameOver} />
        </React.Suspense>
      </Canvas>
    </div>
  );
}
