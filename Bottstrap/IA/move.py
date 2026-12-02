import pandas as pd
import numpy as np
import sklearn as sk
from sklearn.metrics.pairwise import cosine_similarity
# import sklearn.metrics.pairwise

Matrice = np.array([
    [5, 4, 0, 0, 5, 4, 0, 0],
    [4, 5, 0, 1, 4, 5, 0, 5],
    [0, 1, 5, 4, 0, 0, 5, 2],
    [5, 0, 2, 0, 4, 0, 3, 0],
    [1, 0, 4, 5, 0, 2, 5, 0],
    [0, 4, 0, 2, 5, 5, 0, 4] 
])


def nearest_neighbour(nombre_voison, user):
    Matrice_cos = cosine_similarity(Matrice)
    Matrice_user = Matrice_cos[user]
    
    Matrice_user[user] = -1  
    idx = np.argsort(Matrice_user)[::-1][:nombre_voison]
    return(idx)


# print(nearest_neighbour(1, 0))

# ambivalence affective 



ratings = pd.read_csv("ml-100k/u.data", sep="\t", header=None, names=["user_id", "movie_id", "rating", "timestamp"])
user_movie = ratings.pivot_table(index="user_id", columns="movie_id", values="rating")

user_movie = user_movie.fillna(0).to_numpy()

movies = pd.read_csv("ml-100k/u.item", sep="|", header=None, encoding="latin-1", usecols=[0, 1], names=["movie_id", "title"])


def recommend(user, k, n_neighbors, movie):
    # sims = similarite entre le user et les autres
    Matrice_cos = cosine_similarity(movie)
    sims = Matrice_cos[user].copy()
    sims[user] = -1
    # argsort trie selon un ordre
    idx = np.argsort(sims)[::-1][:n_neighbors]

    score = sims[idx] @ movie[idx]

    # on fait un masque, tout les rating du user > a 0 on les stock
    masque = movie[user] > 0
    # o met -infinie aux valeurs qui avaient deja un rating avant
    score[masque] = -np.inf 

    return np.argsort(score)[-k:][::-1]
    # return 
    
    

def meilleur(valeurs):
    for element in valeurs:
        return movies.loc[movies['movie_id']== element, "title"]


def oublie(user):
    user_movie_copy = user_movie.copy()
    recommandation = recommend(user, 50, 50, user_movie_copy)
    meilleur(recommandation)


    index_oublier = np.where(user_movie_copy[user] == 5)
    index = np.random.choice(index_oublier[0])
    print("index oublie", index, movies.loc[movies['movie_id']==index, "title"])
    user_movie_copy[user][index] = 0

    print(" =-===========================")
    recommandation = recommend(user, 50 , 50, user_movie_copy)

    position_film = np.where(recommandation == index)[0]
    if (position_film):
        print("position film : ", position_film[0] +1)
        
    meilleur(recommandation)


    


# print(user_movie[1][49])
# print(np.where(user_movie[1] == 5))         # (array([ 49,  99, 126, 241, 250, 271, 274, 282, 284, 301, 310, 312, 315]),)

oublie(1)