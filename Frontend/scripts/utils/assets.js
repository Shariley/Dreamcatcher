/**
 * Returns the resolved URL of a local image asset.
 * @param {string} id
 * @returns {string}
 */
function getAssetSrc(id) {
    const element = document.getElementById(id);

    if (!(element instanceof HTMLImageElement)) {
        throw new Error(`Image asset not found: ${id}`);
    }

    return element.src;
}