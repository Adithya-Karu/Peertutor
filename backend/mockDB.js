
const users = [];

export const mockDB = {
  users: {
    find: async (query) => {
      if (query.email) {
        return users.find(u => u.email === query.email);
      }
      return users;
    },
    
    findById: async (id) => {
      return users.find(u => u._id === id);
    },
    
    create: async (userData) => {
      const newUser = {
        _id: Date.now().toString(),
        ...userData,
        createdAt: new Date()
      };
      users.push(newUser);
      return newUser;
    }
  }
};
