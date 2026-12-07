// Fotografias ilustrativas reais do Wikimedia Commons; autoria e licença por arquivo.
export const photos = Object.freeze({
  "Cookie de Chocolate Belga": {
    "file": "Chocolate_Chip_Cookies_(52830876991).jpg",
    "author": "Choo Yut Shing",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Chocolate_Chip_Cookies_%2852830876991%29.jpg",
    "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Chocolate_Chip_Cookies_%2852830876991%29.jpg/960px-Chocolate_Chip_Cookies_%2852830876991%29.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/c/c0/Chocolate_Chip_Cookies_%2852830876991%29.jpg"
  },
  "Cookie de Pistache": {
    "file": "Pistachio_cookie_-_Caccia_and_Tails_2025-08-28.jpg",
    "author": "Andy Li",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Pistachio_cookie_-_Caccia_and_Tails_2025-08-28.jpg",
    "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Pistachio_cookie_-_Caccia_and_Tails_2025-08-28.jpg/960px-Pistachio_cookie_-_Caccia_and_Tails_2025-08-28.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/8/8f/Pistachio_cookie_-_Caccia_and_Tails_2025-08-28.jpg"
  },
  "Caixa de Brigadeiros": {
    "file": "Brigadeiros.jpg",
    "author": "Rodrigogomesonetwo",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Brigadeiros.jpg",
    "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Brigadeiros.jpg/500px-Brigadeiros.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/5/57/Brigadeiros.jpg"
  },
  "Brownie de Cacau 70%": {
    "file": "Homemade_brownies.png",
    "author": "Marius Vassnes",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Homemade_brownies.png",
    "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Homemade_brownies.png/960px-Homemade_brownies.png",
    "original": "https://upload.wikimedia.org/wikipedia/commons/e/e1/Homemade_brownies.png"
  },
  "Cheesecake de Frutas Vermelhas": {
    "file": "Baked_cheesecake_with_raspberries_and_blueberries.jpg",
    "author": "zingyyellow",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Baked_cheesecake_with_raspberries_and_blueberries.jpg",
    "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Baked_cheesecake_with_raspberries_and_blueberries.jpg/960px-Baked_cheesecake_with_raspberries_and_blueberries.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/e/ea/Baked_cheesecake_with_raspberries_and_blueberries.jpg"
  },
  "Torta de Limão Siciliano": {
    "file": "Tarte_au_citron_meringuée_crème_chantilly.jpg",
    "author": "Arnaud 25",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Tarte_au_citron_meringu%C3%A9e_cr%C3%A8me_chantilly.jpg",
    "image": "https://upload.wikimedia.org/wikipedia/commons/b/bf/Tarte_au_citron_meringu%C3%A9e_cr%C3%A8me_chantilly.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/b/bf/Tarte_au_citron_meringu%C3%A9e_cr%C3%A8me_chantilly.jpg"
  },
  "Bolo de Cenoura com Ganache": {
    "file": "Bolo_de_Cenoura_(diagonal),_08-12-2020.jpg",
    "author": "Pedro Toniazzo Terres",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Bolo_de_Cenoura_%28diagonal%29%2C_08-12-2020.jpg",
    "image": "https://upload.wikimedia.org/wikipedia/commons/5/5c/Bolo_de_Cenoura_%28diagonal%29%2C_08-12-2020.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/5/5c/Bolo_de_Cenoura_%28diagonal%29%2C_08-12-2020.jpg"
  },
  "Bolo de Chocolate Intenso": {
    "file": "Bolo_de_chocolate_recheado.jpg",
    "author": "golden_ie",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Bolo_de_chocolate_recheado.jpg",
    "image": "https://upload.wikimedia.org/wikipedia/commons/0/08/Bolo_de_chocolate_recheado.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/0/08/Bolo_de_chocolate_recheado.jpg"
  }
});
export function photoFor(name){return Object.hasOwn(photos,name)?photos[name]:null;}
