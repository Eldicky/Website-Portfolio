"use strict";

/* Project page: the small pictures choose what the laptop or monitor shows. Without JavaScript they open the image. */
const pictures = [...document.querySelectorAll(".stage img")];
const thumbs = [...document.querySelectorAll(".thumbs a")];
const caption = document.querySelector(".stage-caption span");
const fullSize = document.querySelector(".stage-caption a");

function showPicture(index) {
  pictures.forEach((picture, i) => picture.classList.toggle("is-on", i === index));
  thumbs.forEach((thumb, i) => (i === index ? thumb.setAttribute("aria-current", "true") : thumb.removeAttribute("aria-current")));
  caption.textContent = thumbs[index].querySelector("img").alt;
  fullSize.href = thumbs[index].href;
}

thumbs.forEach((thumb, index) =>
  thumb.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    showPicture(index);
  })
);
