<template>
    <div class="game-stats">
        <div class="score-and-level">
            <p>
                <label>{{ score }}</label>
                Score
            </p>
            <p>
                <label>{{ level }}</label>
                Level
            </p>
        </div>
        <ul class="lives">
            <li>Lives:</li>
            <li v-for="(life, index) in livesList" :key="index">
                <img :src="life.url" alt="life" />
            </li>
        </ul>
       
    </div>
</template>

<script setup>
    import { computed } from 'vue';
import ResourceManager from '../utils/ResourceManager';
    const props = defineProps({
        lives: {
            type: Number,
            required: true,
        },
        score: {
            type: Number,
            required: true,
        },
        level: {
            type: Number,
            required: true,
        }
    });

    const livesList = computed(() => [...new Array(props.lives).keys()].map(() => ResourceManager.getResource('_ball')));
</script>