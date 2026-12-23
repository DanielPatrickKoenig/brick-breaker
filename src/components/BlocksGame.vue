<template>
    <div class="blocks-game">
        <GameStats 
            :lives="gameEngine.state?.lives"
            :score="gameEngine.state?.score"
            :level="gameEngine.state?.level"
        />
        <canvas
            ref="gameCanvas"
            :width="dimensions.width"
            :height="dimensions.height"
        >

        </canvas>
        <br />
        <div>
            <button
                class="pause-play-button"
                @click="pauseToggle"
            >
                {{ gameEngine.paused ? 'Resume' : 'Pause' }}
            </button>
        </div>
        <ModalContent v-if="gameEngine.paused">
            <h2>Game Paused</h2>
            <p>Press the button to resume the game.</p>
            <button
                class="pause-play-button"
                @click="pauseToggle"
            >
                Resume
            </button>
        </ModalContent>
        <ModalContent v-if="gameEngine?.state?.isGameOver()">
            <h2>Game Over</h2>
            <p>Your game has ended. Press the button to restart.</p>
            <button
                class="pause-play-button"
                @click="reStartGame"
            >
                Restart
            </button>
        </ModalContent>
    </div>
</template>

<script setup>
    import { GameEngine } from '../engine/GameEngine';
    import { onMounted, ref, useTemplateRef } from 'vue';
    import ResourceManager from '../utils/ResourceManager';
    import RenderingManager from '../utils/RenderingManager';
    import config from '../assets/config.json';
    import burst from '../assets/burst.json';
    import upArrow from '../assets/upArrow.json';
    import heart from '../assets/heart.json';
    import GameStats from './GameStats.vue';
    import ModalContent from './ModalContent.vue';

    const gameEngine = ref({});
    const lastTime = ref(0);
    const lastBlocks = ref([]);
    const dragging = ref(false);
    const gameCanvasRef = useTemplateRef('gameCanvas');
    const dimensions = {
        width: config.width,
        height: config.height,
    };

    const percentageToPixels = (percentage, dimension) => (percentage / 100) * dimension;

    const frame = (time) => {
        // Update and render the game engine here
        if (lastTime.value === 0) lastTime.value = time;
        const deltaTime = Math.min(0.1, (time - lastTime.value) / 1000);
        lastTime.value = time;
        const snapshot = gameEngine.value.update(deltaTime);
        drawBlocks(snapshot);
        drawBall(snapshot.ball);
        drawPaddle(snapshot.paddle);
        animateDeadBlocks(snapshot.blocks, snapshot);
        
        if (!gameEngine.value.paused) RenderingManager.renderAll({ deltaTime, context: gameCanvasRef.value.getContext('2d') });
        // console.log(dragging.value);
        // console.log(snapshot);
        requestAnimationFrame(frame);
    };

    const animateDeadBlocks = (blocks, snapshot) => {
        const gridTop = percentageToPixels(gameEngine.value.blockGrid.gridTop, dimensions.height);
        const gapX = percentageToPixels(gameEngine.value.blockGrid.gapX, dimensions.width);
        const gapY = percentageToPixels(gameEngine.value.blockGrid.gapY, dimensions.height);
        const actualWidth = percentageToPixels(snapshot.blocks[0].width, dimensions.width);
        const actualHeight = percentageToPixels(snapshot.blocks[0].height, dimensions.height);
        const size = {
            width: 206 * 2,
            height: 196 * 2,
        };
        

        const blocksJustDied = blocks
            .filter(block => !block.alive && lastBlocks.value.some(lastBlock => lastBlock.col === block.col && lastBlock.row === block.row && lastBlock.alive))
            .map(block => ({ ...block, frame: 0, totalFrames: burst.frames.length }));
        
        if (blocksJustDied.length) {
            blocksJustDied.forEach(block => {
                RenderingManager.removeAsset(`block-${block.row}-${block.col}`);
                RenderingManager.addAsset({
                    id: `burst-${block.row}-${block.col}`,
                    type: 'animation',
                    data: burst,
                    image: ResourceManager.getResource('_burst').image,
                    context: gameCanvasRef.value.getContext('2d'),
                    width: size.width,
                    height: size.height,
                    left: (block.col * (actualWidth + gapX) - (size.width / 2.5)),
                    top: gridTop + ((block.row * (actualHeight + gapY)) - (size.height / 2.5)),
                    loop: false
                });
            });
        }
        lastBlocks.value = blocks;
    }

    const drawBlocks = (snapshot) => {
        const gridTop = percentageToPixels(gameEngine.value.blockGrid.gridTop, dimensions.height);
        const gapX = percentageToPixels(gameEngine.value.blockGrid.gapX, dimensions.width);
        const gapY = percentageToPixels(gameEngine.value.blockGrid.gapY, dimensions.height);
        const actualWidth = percentageToPixels(snapshot.blocks[0].width, dimensions.width);
        const actualHeight = percentageToPixels(snapshot.blocks[0].height, dimensions.height);
        // console.log(snapshot);
        snapshot.blocks.forEach(block => {
            if (block.alive) {
                let resource = ResourceManager.getResource(`_${block.row + 1}`);
                let type = 'image';
                let data = null;
                if (block.type === 'chain') {
                    data = upArrow;
                    type = 'animation';
                    resource = ResourceManager.getResource('_up');
                } else if (block.type === 'life') {
                    data = heart;
                    type = 'animation';
                    resource = ResourceManager.getResource('_life');
                }

                RenderingManager.addAsset({
                    id: `block-${block.row}-${block.col}`,
                    type,
                    data,
                    image: resource.image,
                    context: gameCanvasRef.value.getContext('2d'),
                    width: actualWidth,
                    height: actualHeight,
                    left: block.col * (actualWidth + gapX),
                    top: gridTop + (block.row * (actualHeight + gapY)),
                    loop: false
                });
            }
        });
    };

    const drawBall = (ball, color = '#000000') => {
        const ballX = percentageToPixels(ball.x, dimensions.width);
        const ballY = percentageToPixels(ball.y, dimensions.height);
        const ballRadius = percentageToPixels(ball.radius, dimensions.width);
        RenderingManager.addAsset({
            id: 'ball',
            type: 'image',
            data: ResourceManager.getResource('_ball'),
            image: ResourceManager.getResource('_ball').image,
            context: gameCanvasRef.value.getContext('2d'),
            width: ballRadius * 2,
            height: ballRadius * 2,
            left: ballX - ballRadius,
            top: ballY - ballRadius,
            loop: false
        });
        RenderingManager.updateAsset('ball', {
            left: ballX - ballRadius,
            top: ballY - ballRadius,
        });
    };

    const drawPaddle = (paddle, color = '#000000') => {
        const paddleX = percentageToPixels(paddle.x - (paddle.width / 2), dimensions.width);
        const paddleY = percentageToPixels(paddle.y - (paddle.height / 2), dimensions.height);
        const paddleWidth = percentageToPixels(paddle.width, dimensions.width);
        const paddleHeight = percentageToPixels(paddle.height, dimensions.height);
        RenderingManager.addAsset({
            id: 'paddle',
            type: 'image',
            data: ResourceManager.getResource('_paddle'),
            image: ResourceManager.getResource('_paddle').image,
            context: gameCanvasRef.value.getContext('2d'),
            width: paddleWidth,
            height: paddleHeight,
            left: paddleX,
            top: paddleY,
            loop: false
        });
        RenderingManager.updateAsset('paddle', {
            left: paddleX,
            top: paddleY,
        });
    };

    const movePointer = (clientX) => {
        const rect = gameCanvasRef.value.getBoundingClientRect();
        const percent = ((clientX - rect.left) / rect.width) * 100;
        // console.log(percent);
        // const pixels = percentageToPixels(percent, dimensions.width);
        // console.log(pixels);
        gameEngine.value.setPaddlePosition(percent);
    };

    const pauseToggle = () => {
        if (!gameEngine.value) return;
        gameEngine.value.paused = !gameEngine.value.paused;
    };
    
    const reStartGame = () => {
        window.location.reload();
    };
    onMounted(() => {
        gameEngine.value = new GameEngine(config);
        gameEngine.value.start();
        // console.log(gameEngine.value);
        requestAnimationFrame(frame);

        window.addEventListener('keydown', (event) => {
            if (gameEngine.value.paused) return;
            const action = gameEngine.value.input.mapKeyCode(event.code);
            if (action === 'left') gameEngine.value.input.pressLeft();
            if (action === 'right') gameEngine.value.input.pressRight();
            if (gameEngine.value.input.mapLaunchKeyCode(event.code)) gameEngine.value.launchBall();
        });

        window.addEventListener('keyup', (event) => {
            if (gameEngine.value.paused) return;
            const action = gameEngine.value.input.mapKeyCode(event.code);
            if (action === 'left') gameEngine.value.input.releaseLeft();
            if (action === 'right') gameEngine.value.input.releaseRight();
        });

        gameCanvasRef.value.addEventListener('pointerdown', (event) => {
            if (gameEngine.value.paused) return;
            dragging.value = true;
            movePointer(event.clientX);
            gameEngine.value.launchBall();
        });
        window.addEventListener('pointermove', (event) => {
            if (gameEngine.value.paused) return;
            // console.log(event.clientX);
            if (dragging.value) movePointer(event.clientX);
        });
        window.addEventListener('pointerup', () => {
            if (gameEngine.value.paused) return;
            dragging.value = false;
        });
    });
</script>

<style>
    html {
        font-size: 2.5vw !important;
    }
    body {
        background-color: #ffd956;
    }
    .blocks-game {
        justify-content: center;
        align-items: center;
    }

    canvas {
        border-left: 1px solid #000;
        border-right: 1px solid #000;
        width: 36rem;
        height: 40.5rem;
        touch-action: none;
        margin: 0 auto;
        display: block;
    }
    .game-stats {
        display: flex;
        justify-content: space-between;
        flex-direction: row-reverse;
        font-weight: bold;
        font-size: 1rem 1rem 0;
        width: 34rem;
        margin: 0 auto;
        padding: 0 1rem;
        background-color: rgba(0, 0, 0, 0.5);
        color: #fff;
    }
    .game-stats .score-and-level {
        display: flex;
        justify-content: space-between;
    }
    .game-stats .score-and-level p {
        display: flex;
        flex-direction: column;
        margin-left: 2rem;
        
    }
    .game-stats .lives {
        display: flex;
        align-items: center;
        margin: 0;
        padding: 0;
    }
    .game-stats .lives li {
        margin-right: 0.5rem;
        display: block;
    }
    .game-stats .lives li img {
        width: 1.5rem;
    }
    .pause-play-button {
        border: none;
        padding: 1rem;
        background-color: rgba(0, 0, 0, 0.5);
        color: #fff;
        font-weight: bold;
        cursor: pointer;
        border-radius: 0.5rem;
        display: block;
        margin: 0 auto;
    }
    @media (min-width: 768px) {
        html {
            font-size: 1vw !important;
        }
        canvas {
            width: 40rem;
            height: 45rem;
        }
        .game-stats {
            width: 38rem;
        }
    }
    .modal-content {
        position: fixed;
        inset: 0;
        display: flex;
        justify-content: center;
        align-items: center;
        background-color: rgba(0, 0, 0, 0.8);
    }
    .modal-content .inner-content {
        background-color: #eeeeee;
        padding: 2rem;
        border-radius: 0.5rem;
        max-width: 500px;
        width: 100%;
        color: #000;
        
    }
    .modal-content .inner-content button {
        margin-top: 1rem;
    }
</style>