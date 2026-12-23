import { resources, base } from '../assets/resources.json';
import { timeDelay, getParam } from './utilities';
export default class ResourceManager {
    static INSTANCE = null;
    static getInstance () {
        if (!ResourceManager.INSTANCE) {
            ResourceManager.INSTANCE = new ResourceManager();
        }
        return ResourceManager.INSTANCE;
    }
    static getResource (name) {
        return ResourceManager.getInstance().resourceList.find(item => item.name === name);
    }
    constructor () {
        const locale = getParam('locale');
        this.progress = 0;
        this.loadCount = 0;
        this.onProgress = null;
        this.resourceList = Object.keys(resources)
            .map(name => ({
                url: `${base}${locale === 'ca' ? 'ca/' : '' }${resources[name]}`,
                name
            }));
    }

    async loadImage(url) {
        const img = new Image();
        await new Promise((resolve, reject) => {
        
            img.onload = () => resolve(img);

            img.onerror = (err) => reject(new Error(`Failed to load image at ${url}`));
            
            img.src = url; // Starts the network request
        });
        this.loadCount++;
        this.progress = (this.loadCount / this.resourceList.length) * 100;
        if (this.onProgress) this.onProgress(this.progress);
        return img;
    }

    async loadImages (onProgress) {
        this.onProgress = onProgress;
        this.resourceList.forEach(async (item, i) => {
             this.resourceList[i].image = await this.loadImage(this.resourceList[i].url);
        });

        while (this.loadCount < this.resourceList.length) {
            await timeDelay(10);
        }
    }

    
}