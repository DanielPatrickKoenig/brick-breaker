export default class RenderingManager {
    static INSTANCE = null;
    static getInstance () {
        if (!RenderingManager.INSTANCE) {
            RenderingManager.INSTANCE = new RenderingManager();
        }
        return RenderingManager.INSTANCE;
    }
    constructor() {
        this.assets = [];
    }

    static updateAsset(id, properties) {
        const asset = RenderingManager.getInstance().assets.map((item, index) => ({ ...item, index })).find(asset => asset.id === id);
        if (!asset) return;
        RenderingManager.getInstance().assets[asset.index] = { ...asset, ...properties };
    }

    static addAsset({ id, type, data, image, context, width, height, left, top, loop, fps = 24, alpha = 1 }) {
        const foundAsset = RenderingManager.getInstance().assets.find(asset => asset.id === id);
        if (foundAsset) return;
        const asset = { id, type, data, image, context, width, height, left, top, loop, fps, alpha, frame: 0, rawFrame: 0 };
        RenderingManager.getInstance().assets.push(asset);
    }

    static removeAsset(id) {
        RenderingManager.getInstance().assets = RenderingManager.getInstance().assets.filter(asset => asset.id !== id);
    }

    static renderAll({ deltaTime = 0.1, context }) {
        context.clearRect(0, 0, context.canvas.width, context.canvas.height);
        RenderingManager.getInstance().assets.forEach(asset => {
            RenderingManager.getInstance().renderAsset(asset.id, deltaTime, context);
        });
    }

    renderAsset(id, deltaTime, context) {
        let foundAsset = this.assets.find(asset => asset.id === id);
        if (!foundAsset) {
            return;
        }
        const currentContext = foundAsset.context || context;
        if (foundAsset.type === 'image') {
            currentContext.drawImage(foundAsset.image, foundAsset.left, foundAsset.top, foundAsset.width, foundAsset.height);
        }
        else if (foundAsset.type === 'rect') {
            currentContext.fillStyle = foundAsset.color || '#000000';
            currentContext.fillRect(foundAsset.left, foundAsset.top, foundAsset.width, foundAsset.height);
        }
        else if (foundAsset.type === 'circle') {
            currentContext.beginPath();
            currentContext.arc(foundAsset.left, foundAsset.top, foundAsset.width / 2, 0, Math.PI * 2);
            currentContext.fillStyle = foundAsset.color || '#000000';
            currentContext.fill();
        }
        else if (foundAsset.type === 'animation') {
            foundAsset.rawFrame += Math.min(1, foundAsset.fps / 60) * deltaTime * 60;
            foundAsset.totalFrames = foundAsset.data.frames.length;
            const { x, y, w, h } = foundAsset.data.frames[foundAsset.frame].frame;
            if (foundAsset.loop) {
                foundAsset.frame = Math.floor(foundAsset.rawFrame) % foundAsset.totalFrames;
            }

            else {
                foundAsset.frame = Math.floor(foundAsset.rawFrame) ;
                if (foundAsset.frame >= foundAsset.totalFrames - 1) {
                    foundAsset.frame = foundAsset.totalFrames - 1;
                    RenderingManager.removeAsset(id);
                }
            }
            currentContext.drawImage(foundAsset.image, x, y, w, h, foundAsset.left, foundAsset.top, foundAsset.width, foundAsset.height);
        }
    }
}
