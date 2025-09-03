import { asyncLoadCSS } from './async-load-css';
import { DEFAULT_OPTIONS } from './constants';

export class FancyboxLoader {
    static #instance: FancyboxLoader;
    #options;
    #fancyboxModule: any = null;

    static init(options?: any) {
        return (this.#instance ??= new FancyboxLoader(options));
    }

    constructor(options: any) {
        this.#options = { ...DEFAULT_OPTIONS, ...options };
        document.addEventListener('click', this.#handleDocumentClick);
    }

    #handleDocumentClick = async (event: MouseEvent) => {
        const { containerDataAttr } = this.#options;
        const target = event.target as HTMLElement;
        const trigger = target.closest<HTMLAnchorElement>(`[${containerDataAttr}]`);

        if (trigger) {
            event.preventDefault();
            await this.#openFancybox(trigger);
        }
    };

    async #openFancybox(trigger: HTMLAnchorElement) {
        const { fancyboxOptions, containerDataAttr, virtualGalleryItems } = this.#options;
        const galleryAttrValue = trigger.getAttribute(containerDataAttr);
        const foundedVirtualGallery = virtualGalleryItems.find((gallery: any) => gallery.galleryContainerAttr === galleryAttrValue);
        const galleryItems = foundedVirtualGallery ? foundedVirtualGallery.images : this.#getGalleryItems(trigger);
        const unmountLoader = this.#getLoader();

        try {
            if (!this.#fancyboxModule) {
                await this.#loadFancyBox();
            }
            
            const clickedImageIndex = galleryItems.findIndex((el: any)=> el.src === trigger.href);

            console.log(this.#fancyboxModule?.Fancybox)
            this.#fancyboxModule?.Fancybox.show(galleryItems, {
                ...fancyboxOptions,
                startIndex: clickedImageIndex
            });
        }
        finally {
            unmountLoader();
        }
    }

    #getGalleryItems(clickedElement: HTMLAnchorElement) {
        const { containerDataAttr } = this.#options;
        const gallerySelector = clickedElement.getAttribute(containerDataAttr);
        const galleryElements = 
            document.querySelectorAll<HTMLAnchorElement>(`[${containerDataAttr}="${gallerySelector}"]`);
        
        return [...galleryElements].map((item) => {
            const imgItem = item.querySelector('img');
            const thumbSrc = 
                imgItem?.getAttribute('src') 
                || imgItem?.getAttribute('data-src') 
                || imgItem?.getAttribute('data-src') 
                || '';
            
            return {
                src: item.href,
                thumb: thumbSrc
            }
        });
    }

    async #loadFancyBox() {
        const { cssUrl } = this.#options;

        try {
            await asyncLoadCSS(cssUrl);
            this.#fancyboxModule = await import('@fancyapps/ui');
        }
        catch (error) {
            console.error('Fancybox load error:', error);
        }
    }

    #getLoader() {
        if (this.#options.loaderTemplate) {
            return this.#options.loaderTemplate();
        }

        const overlay = document.createElement('div');
        const style = document.createElement('style');

        overlay.style.position = 'fixed';
        overlay.style.inset = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.backgroundColor = 'rgba(255, 255, 255, 0.8)';
        overlay.style.zIndex = '100';
        overlay.style.animation = 'pulse 2.5s infinite';

        style.textContent = `
            @keyframes pulse {
                0% { opacity: 0.8; }
                70% { opacity: 0.4; }
                100% { opacity: 0.8; }
            }
        `;
        document.head.appendChild(style);
        document.body.append(overlay);

        return () => {
            overlay.remove();
            style.remove();
        };
    }
}