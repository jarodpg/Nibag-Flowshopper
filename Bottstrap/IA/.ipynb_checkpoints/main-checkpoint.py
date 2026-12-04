import numpy as np


Matrice = np.array([
    [5, 4, 0, 0, 5, 4, 0, 0],
    [4, 5, 0, 1, 4, 5, 0, 5],
    [0, 1, 5, 4, 0, 0, 5, 2],
    [5, 0, 2, 0, 4, 0, 3, 0],
    [1, 0, 4, 5, 0, 2, 5, 0],
    [0, 4, 0, 2, 5, 5, 0, 4] 
])


def Cos_2f(V1, V2):
    return (np.dot(V1, V2) / (np.linalg.norm(V1) * np.linalg.norm(V2)))



# print(Cos_2f(Matrice[0,:], Matrice[1:,:]))


def COmpare_all():
    meilleur_i = -1
    meilleur_result = 0
    for i in range(len(Matrice)):
        tp = Cos_2f(Matrice[0,:], Matrice[i,:])
        if (tp > meilleur_i):
            meilleur_i = i
            meilleur_result = tp

    print(meilleur_i, meilleur_result)




def Tortimer_Score_all():
    Tortimer_array = Matrice[0,:]
    lst_item_pas_achete = [2, 3, 6, 7]

    for produit in lst_item_pas_achete:
        valeur = []
        for i in range(1, len(Matrice)):
            villager_matrice = Matrice[i,:]

            villager_cos = Cos_2f(Tortimer_array, villager_matrice)
            print(villager_matrice[produit])
            valeur.append(villager_matrice[produit]  * villager_cos)
        Tortimer_array[produit] = sum(valeur)


    print(Tortimer_array)

Tortimer_Score_all()