// The item's photo, or a coloured square with its initials when there is no photo.
const COLOURS = ['#d8ebf7', '#fde7c9', '#e6dcd0', '#e3e8f7', '#fff0b8', '#e0f0da', '#fadad4', '#f2e8d2'];

export function itemPicture(product) {
  if (product.photo) {
    const image = document.createElement('img');
    image.className = 'item-picture';
    image.src = product.photo;
    image.alt = '';
    return image;
  }
  const square = document.createElement('span');
  square.className = 'item-picture';
  square.style.background = COLOURS[product.id % COLOURS.length];
  square.setAttribute('aria-hidden', 'true');
  square.textContent = product.name.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  return square;
}
