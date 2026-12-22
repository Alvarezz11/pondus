# Generador del catálogo de técnica

Crea las imágenes de `web/public/assets/tecnica-1/` y los datos de `web/src/tecnica/`. La app no lo necesita para funcionar.

El cuerpo es la malla y el esqueleto de [MakeHuman](https://github.com/makehumancommunity/makehuman), publicados con licencia CC0. No se incluyen aquí.

```bash
pip install numpy scipy pillow
git clone --depth 1 https://github.com/makehumancommunity/makehuman
gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC ras.c -o ras.so -lm
python3 cuerpo.py && python3 musculos.py   # prepara el cuerpo
python3 foto.py 0 18                       # hoja de revisión de los ejercicios 0 a 17
python3 exportar.py ../..                  # imágenes y datos (--datos: solo datos)
```

- `ejer.py`: cada ejercicio, con sus dos posturas, el material y la cámara.
- `textos.py` e `ingles.py`: textos en español y en inglés.
- Si cambias imágenes ya publicadas, sube el número de `V` en `exportar.py`: el navegador las guarda para siempre.
