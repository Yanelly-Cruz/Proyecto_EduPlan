
-- Importa argumentos de terminal y funciones de ordenamiento.
import System.Environment (getArgs)
import Data.List (sortOn)

-- Tipo de dato: identificador, estado, prioridad y días restantes.
data Tarea = Tarea Int Int Int Int deriving Show

-- Función recursiva que separa una cadena por comas.
separar :: String -> [String]
separar s = case break (== ',') s of
  (a, []) -> [a]
  (a, _:b) -> a : separar b

-- Convierte los argumentos en una tarea mediante map y pattern matching.
leer :: String -> Tarea
leer s = case map read (separar s) of
  [i,e,p,d] -> Tarea i e p d
  _ -> error "Entrada invalida"

-- Función pura que ordena por estado, prioridad, días e identificador.
ordenar :: [Tarea] -> [Tarea]
ordenar = sortOn (\(Tarea i e p d) -> (e,p,d,i))

-- Lee argumentos y muestra los identificadores ordenados. Demostración independiente de la interfaz.
main :: IO ()
main = do
  args <- getArgs
  putStrLn (unwords (map (\(Tarea i _ _ _) -> show i) (ordenar (map leer args))))
